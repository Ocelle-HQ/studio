// Red cases of research R13 (FR-019): nothing parses the raw Spec Kit trees. The check searches every tracked file
// outside the raw trees, as text, for the raw-tree path fragment, and fails on a file outside the closed allow-list;
// it checks the raw trees' entries from the path listing alone; and it never opens a file under the raw trees, so it
// is not a third reader of them (analysis I3). Each case imports no-parse.mjs directly (analysis U6) and runs it on a
// small scratch repository, except the cases that read the real checkout.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, relative } from 'node:path';
import {
  RAW_DIR, RAW_FRAGMENT, RAW_SPECIFY_ENTRIES, RAW_TOP_LEVEL, REFERENCE_ALLOW_LIST, ROOT, runNoParse, trackedFiles,
} from './no-parse.mjs';
import * as noParse from './no-parse.mjs';

const CLI = join(ROOT, 'scripts/spec-kit-contract/no-parse.mjs');
const FRAGMENT = 'spec-kit/fixtures/raw';
const RAW = 'contracts/spec-kit/fixtures/raw';
const SITUATIONS = ['empty-project', 'spec-only', 'tasks-in-progress', 'with-checklists', 'with-workflow-run', 'unknown-content'];

const gitEnv = () => Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
const git = (root, ...args) => {
  const r = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8', env: gitEnv() });
  assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
};

/** One raw tree with every allowed entry, and a reader-free repository around it. */
function baseFiles() {
  return {
    [`${RAW}/demo/.agent-commands/speckit.plan.md`]: `# Plan\n\nMentions ${FRAGMENT} in its own text.\n`,
    [`${RAW}/demo/.specify/.gitignore`]: 'feature.json\n',
    [`${RAW}/demo/.specify/init-options.json`]: '{ "speckit_version": "1.4.8" }\n',
    [`${RAW}/demo/.specify/integration.json`]: '{}\n',
    [`${RAW}/demo/.specify/integrations/generic.manifest.json`]: '{}\n',
    [`${RAW}/demo/.specify/memory/constitution.md`]: '# Constitution\n',
    [`${RAW}/demo/.specify/scripts/bash/common.sh`]: '#!/usr/bin/env bash\n',
    [`${RAW}/demo/.specify/templates/spec-template.md`]: '# Spec\n',
    [`${RAW}/demo/.specify/workflows/workflow-registry.json`]: '{}\n',
    [`${RAW}/demo/specs/001-garden-plan/spec.md`]: '# Garden plan\n',
    'contracts/spec-kit/fixtures/model/demo/project.yaml': 'op: getProject\n',
    'scripts/build.mjs': "console.log('no reference here');\n",
    'README.md': '# Repo\n\nThe corpus lives in contracts/spec-kit/fixtures/.\n',
  };
}

function scratch(t, files = {}) {
  const root = mkdtempSync(join(tmpdir(), 'spec-kit-no-parse-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '-q');
  for (const [rel, text] of Object.entries({ ...baseFiles(), ...files })) {
    if (text === null) continue;
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    writeFileSync(join(root, rel), text);
  }
  git(root, 'add', '-A');
  return root;
}

/** Run the check with a reader that records every path it opens (absolute paths, as the check passes them). */
function spied(root) {
  const opened = [];
  const result = runNoParse({ root, readFile: (path) => (opened.push(relative(root, path).split('\\').join('/')), readFileSync(path, 'utf8')) });
  return { ...result, opened };
}

const rawOpened = (opened) => opened.filter((p) => p.startsWith(`${RAW}/`) || p.includes(FRAGMENT));

test('the constants are those of research R11 and R13', () => {
  assert.equal(RAW_DIR, `${RAW}/`);
  assert.equal(RAW_FRAGMENT, FRAGMENT);
  assert.deepEqual([...REFERENCE_ALLOW_LIST], [
    'scripts/spec-kit-contract/no-copy.mjs',
    'scripts/spec-kit-contract/no-copy.test.mjs',
    'scripts/spec-kit-contract/no-parse.mjs',
    'scripts/spec-kit-contract/no-parse.test.mjs',
    'contracts/spec-kit/fixtures/PROVENANCE.md',
    'contracts/spec-kit/README.md',
    'NOTICE',
    'specs/018-spec-kit-read-model/',
    'eslint.config.mjs',
  ]);
  assert.deepEqual([...RAW_TOP_LEVEL], ['.agent-commands', '.specify', 'specs']);
  assert.deepEqual([...RAW_SPECIFY_ENTRIES], ['.gitignore', 'init-options.json', 'integration.json', 'integrations', 'memory', 'scripts', 'templates', 'workflows']);
});

test('trackedFiles lists the tracked files only, repository-relative', (t) => {
  const root = scratch(t);
  writeFileSync(join(root, 'untracked.txt'), `${FRAGMENT}\n`);
  const files = trackedFiles(root);
  assert.ok(files.includes('scripts/build.mjs') && files.includes(`${RAW}/demo/specs/001-garden-plan/spec.md`), files.join('\n'));
  assert.ok(!files.includes('untracked.txt'));
});

test('a clean scratch tree passes, searches the files outside the raw trees and opens none inside them', (t) => {
  const result = spied(scratch(t));
  assert.equal(result.code, 0, result.lines.join('\n'));
  assert.deepEqual(result.findings, []);
  assert.deepEqual(rawOpened(result.opened), [], `opened under the raw trees: ${rawOpened(result.opened).join(', ')}`);
  assert.deepEqual(result.opened.sort(), ['README.md', 'contracts/spec-kit/fixtures/model/demo/project.yaml', 'scripts/build.mjs']);
  assert.equal(result.lines.at(-1), 'no-parse: 0 findings (3 files searched, 1 raw trees)');
});

test('a seeded reference to the raw-tree path from a file outside the allow-list fails, naming the file', (t) => {
  const reader = 'scripts/spec-kit-reader.mjs';
  const result = spied(scratch(t, { [reader]: `const dir = 'contracts/${FRAGMENT}/spec-only';\n` }));
  assert.equal(result.code, 1, result.lines.join('\n'));
  assert.deepEqual(result.findings.map((f) => [f.kind, f.path]), [['reference', reader]]);
  assert.ok(result.lines.includes(`no-parse: ${reader}: names ${FRAGMENT} outside the allow-list`), result.lines.join('\n'));
  assert.deepEqual(rawOpened(result.opened), []);
});

test('a reference from a look-alike path outside the allow-list fails (no prefix match)', (t) => {
  const files = {
    'specs/019-other-mission/notes.md': `${FRAGMENT}\n`,
    'scripts/spec-kit-contract/no-copy.mjs.bak': `${FRAGMENT}\n`,
    'contracts/spec-kit/README.md.orig': `${FRAGMENT}\n`,
  };
  const result = spied(scratch(t, files));
  assert.equal(result.code, 1, result.lines.join('\n'));
  assert.deepEqual(result.findings.map((f) => f.path).sort(), Object.keys(files).sort());
});

test('every allow-listed file may name the raw-tree path and is not opened', (t) => {
  const files = {};
  for (const entry of REFERENCE_ALLOW_LIST) files[entry.endsWith('/') ? `${entry}research.md` : entry] = `See contracts/${FRAGMENT}/.\n`;
  assert.equal(Object.keys(files).length, 9);
  const result = spied(scratch(t, files));
  assert.equal(result.code, 0, result.lines.join('\n'));
  assert.deepEqual(result.findings, []);
  assert.deepEqual(result.opened.filter((p) => Object.hasOwn(files, p)), []);
  assert.equal(result.lines.at(-1), 'no-parse: 0 findings (3 files searched, 1 raw trees)');
});

test('a raw tree with a .claude/ entry, a .env file or a lock under .specify/ fails, from the path listing alone', (t) => {
  const files = {
    [`${RAW}/demo/.claude/settings.local.json`]: '{}\n',
    [`${RAW}/demo/.env`]: 'LOCAL=1\n',
    [`${RAW}/demo/.specify/.workflow-install.lock`]: '',
    [`${RAW}/demo/notes.md`]: '# stray\n',
  };
  const result = spied(scratch(t, files));
  assert.equal(result.code, 1, result.lines.join('\n'));
  assert.deepEqual(result.findings.filter((f) => f.kind === 'entry').map((f) => f.entry).sort(), ['.claude', '.env', '.specify/.workflow-install.lock', 'notes.md']);
  assert.ok(result.lines.includes(`no-parse: ${RAW}/demo: the entry .claude is not allowed`), result.lines.join('\n'));
  assert.ok(result.lines.includes(`no-parse: ${RAW}/demo: the entry .specify/.workflow-install.lock is not allowed`), result.lines.join('\n'));
  assert.deepEqual(rawOpened(result.opened), []);
});

test('no raw tree exits 2 (fail closed)', (t) => {
  const files = Object.fromEntries(Object.keys(baseFiles()).filter((k) => k.startsWith(`${RAW}/`)).map((k) => [k, null]));
  const result = runNoParse({ root: scratch(t, files) });
  assert.equal(result.code, 2, result.lines.join('\n'));
  assert.match(result.lines.join('\n'), /no-parse: fail closed: no raw tree/);
});

test('the real checkout passes with the six raw trees, and no raw-tree file is opened', () => {
  const result = spied(ROOT);
  assert.equal(result.code, 0, result.lines.join('\n'));
  assert.deepEqual(result.findings, []);
  assert.deepEqual(rawOpened(result.opened), [], `opened under the raw trees: ${rawOpened(result.opened).slice(0, 5).join(', ')}`);
  assert.match(result.lines.at(-1) ?? '', new RegExp(`^no-parse: 0 findings \\(\\d+ files searched, ${SITUATIONS.length} raw trees\\)$`));
  const trees = new Set(trackedFiles(ROOT).filter((p) => p.startsWith(`${RAW}/`)).map((p) => p.split('/')[4]));
  assert.deepEqual([...trees].sort(), [...SITUATIONS].sort());
});

test('as a command: exit 1 on a seeded reference, exit 0 on the clean tree', (t) => {
  // process.env spread, so NODE_OPTIONS (the story runner's hook) reaches the child; the GIT_* variables are dropped.
  const env = { ...process.env };
  for (const k of Object.keys(env)) if (k.startsWith('GIT_')) delete env[k];
  delete env.NODE_TEST_CONTEXT;
  const run = (root) => spawnSync(process.execPath, [CLI, root], { encoding: 'utf8', env });
  const seeded = run(scratch(t, { 'docs/reader.md': `${FRAGMENT}\n` }));
  assert.equal(seeded.status, 1, seeded.stdout);
  assert.match(seeded.stdout, /^no-parse: docs\/reader\.md: names spec-kit\/fixtures\/raw outside the allow-list$/m);
  const clean = run(scratch(t));
  assert.equal(clean.status, 0, clean.stdout);
  assert.match(clean.stdout, /^no-parse: 0 findings \(3 files searched, 1 raw trees\)$/m);
});

test('git comes from a fixed location, never from PATH (SonarCloud S4036)', (t) => {
  const { GIT_LOCATIONS } = noParse;
  assert.ok(Array.isArray(GIT_LOCATIONS) && GIT_LOCATIONS.length > 0, 'no-parse.mjs exports GIT_LOCATIONS');
  assert.ok(Object.isFrozen(GIT_LOCATIONS));
  for (const p of GIT_LOCATIONS) assert.ok(isAbsolute(p) && p.endsWith('/git'), p);
  // No git at the fixed locations: fail closed, naming where it looked.
  assert.throws(() => trackedFiles(scratch(t), null), /git not found in \/usr\/bin/);
  // A PATH that holds only a git which always fails: the command must not run it.
  const bin = mkdtempSync(join(tmpdir(), 'spec-kit-no-parse-path-'));
  t.after(() => rmSync(bin, { recursive: true, force: true }));
  writeFileSync(join(bin, 'git'), '#!/bin/sh\necho "the git on PATH ran" >&2\nexit 97\n');
  chmodSync(join(bin, 'git'), 0o755);
  const env = { ...process.env, PATH: bin };
  for (const k of Object.keys(env)) if (k.startsWith('GIT_')) delete env[k];
  delete env.NODE_TEST_CONTEXT;
  const clean = spawnSync(process.execPath, [CLI, scratch(t)], { encoding: 'utf8', env });
  assert.equal(clean.status, 0, `${clean.stdout}${clean.stderr}`);
  assert.match(clean.stdout, /^no-parse: 0 findings \(3 files searched, 1 raw trees\)$/m);
  assert.ok(!`${clean.stdout}${clean.stderr}`.includes('the git on PATH ran'));
});
