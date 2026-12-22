#!/usr/bin/env node
// Suite selection for the story flow (specs/014 plan D4, contracts/story-suites.md, data-model.md "Selection"; FR-008).
// The one place the path-to-suite mapping lives. A suite is selected when it owns a changed path; a changed shared
// input selects every suite. A suite whose tests merely read a changed path it does not own is not selected: the
// selection covers the phase's own tests, and CI is the regression gate for the rest (PLAN-FRESH-1-004 b).
//
//   node story-suites.mjs --from <sha> --to <sha> [--feature <rel-dir>]
//
// run in the main checkout, prints {"suites":[...],"uncovered":[...],"svelte_only":[...],"shared":[...]} and exits 0,
// or 2 on a git or usage error (nothing printed on stdout). The paths are those changed between the two commits
// (renames as a deletion plus an addition), without the --feature directory's. test_pathspec comes from the story
// configuration (the installed copy first, then the source copy), as the flow reads it.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SUITES = ['node', 'contract', 'cargo', 'mission-shell'];

// Shared inputs: every root input outside a suite's owned set that a suite's own build or run reads.
const SHARED_FILES = new Set([
  'pnpm-lock.yaml',
  'pnpm-workspace.yaml',
  'package.json',
  '.npmrc',
  '.nvmrc',
  'tsconfig.base.json',
  'Cargo.toml',
  'Cargo.lock',
  'rust-toolchain.toml',
]);
const SHARED_DIRS = ['contracts/', 'tooling/speckit/', '.specify/extensions/story/'];

// The mission-shell suite owns packages/mission-shell and the directories of its transitive `workspace:` dependencies
// (a drift test in tooling/speckit/test/story-suites.test.mjs holds this list to the manifests).
export const MISSION_SHELL_DIRS = ['packages/mission-shell', 'packages/mission-ui', 'vendor/ocelle'];

const IGNORED_DIRS = ['knowledge/speckit-flows/runs/'];
const CARGO_DIRS = [/^crates\//, /^apps\/[^/]+\/src-tauri\//, /^apps\/dashboard\/server\//];
const MS = 'packages/mission-shell/';

const under = (path, dir) => path.startsWith(dir.endsWith('/') ? dir : `${dir}/`);

// A git pathspec (the :(glob) magic or a plain fnmatch pattern) as a RegExp over repository-relative paths.
function pathspecRegExp(spec) {
  let glob = spec;
  let star = '.*';
  const magic = /^:\(([^)]*)\)(.*)$/.exec(spec);
  if (magic) {
    const words = magic[1].split(',');
    if (words.includes('exclude')) return null;
    glob = magic[2];
    if (words.includes('glob')) star = '[^/]*';
  }
  let re = '';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*' && glob[i + 1] === '*' && star !== '.*') {
      const slashAfter = glob[i + 2] === '/';
      const slashBefore = i === 0 || glob[i - 1] === '/';
      if (slashBefore && slashAfter) {
        re += '(?:.*/)?';
        i += 2;
      } else {
        re += '.*';
        i += 1;
      }
    } else if (c === '*') {
      re += star;
    } else if (c === '?') {
      re += '[^/]';
    } else {
      re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
    }
  }
  // A plain pathspec also matches everything below a directory it names.
  return new RegExp(magic && star !== '.*' ? `^${re}$` : `^${re}(?:/.*)?$`);
}

// The suites that own a path (a set; a *.test.mjs file inside mission-shell's directories is owned by both).
function owners(path) {
  const out = new Set();
  if (path.startsWith('scripts/contract/')) {
    out.add(/^scripts\/contract\/[^/]+\.test\.mjs$/.test(path) || !path.endsWith('.test.mjs') ? 'contract' : 'node');
  } else if (path.endsWith('.test.mjs') || path.startsWith('scripts/') || path.startsWith('tooling/speckit/test/') || path.startsWith('gates/plants/')) {
    out.add('node');
  }
  if (CARGO_DIRS.some((re) => re.test(path))) out.add('cargo');
  if (MISSION_SHELL_DIRS.some((d) => under(path, d))) out.add('mission-shell');
  return out;
}

// The suite that runs a test file, or null when no suite runs it (it is then uncovered when changed).
function runnerOf(path) {
  if (/^scripts\/contract\/[^/]+\.test\.mjs$/.test(path)) return 'contract';
  if (path.endsWith('.test.mjs') || path.startsWith('tooling/speckit/test/')) return 'node';
  if (path.startsWith('gates/plants/') && !path.endsWith('.selftest.ts')) return 'node';
  if (/^(crates\/[^/]+|apps\/[^/]+\/src-tauri|apps\/dashboard\/server)\/tests\//.test(path)) return 'cargo';
  if (path.startsWith(`${MS}test/`)) return 'mission-shell';
  return null;
}

/**
 * The selection for a set of changed paths (repository-relative, the feature directory already dropped).
 * @param {string[]} paths every path changed in the range, deletions included
 * @param {{testPathspec: string[], deleted?: string[]}} options test_pathspec of the story configuration; `deleted`
 *   names the paths that no longer exist at the end of the range: they select their owners, but a deleted test file
 *   is never uncovered or svelte_only (it cannot run)
 * @returns {{suites: string[], uncovered: string[], svelte_only: string[], shared: string[]}}
 */
export function select(paths, { testPathspec = [], deleted = [] } = {}) {
  const specs = testPathspec.map(pathspecRegExp).filter(Boolean);
  const isTest = (p) => specs.some((re) => re.test(p));
  const gone = new Set(deleted);
  const chosen = new Set();
  const shared = [];
  const tests = [];
  const svelteOnly = [];
  for (const path of [...new Set(paths)].filter(Boolean)) {
    if (IGNORED_DIRS.some((d) => under(path, d))) continue;
    if (SHARED_FILES.has(path) || SHARED_DIRS.some((d) => under(path, d))) {
      shared.push(path);
      for (const s of SUITES) chosen.add(s);
    }
    for (const s of owners(path)) chosen.add(s);
    if (gone.has(path) || !isTest(path)) continue;
    tests.push(path);
    if (path.startsWith(`${MS}test/`) && path.endsWith('.test.ts') && !path.startsWith(`${MS}test/logic/`)) svelteOnly.push(path);
  }
  const uncovered = tests.filter((p) => {
    const r = runnerOf(p);
    return r === null || !chosen.has(r);
  });
  return { suites: SUITES.filter((s) => chosen.has(s)), uncovered, svelte_only: svelteOnly, shared };
}

// ---- CLI ----
function configValue(top, key) {
  for (const f of ['.specify/extensions/story/story-config.yml', 'tooling/speckit/extensions/story/story-config.yml']) {
    const file = join(top, f);
    if (!existsSync(file)) continue;
    const m = new RegExp(`^${key}:[ \\t]*(.*)$`, 'm').exec(readFileSync(file, 'utf8'));
    if (!m) return '';
    const v = m[1].trim();
    return v.length >= 2 && v.startsWith('"') && v.endsWith('"') ? v.slice(1, -1) : v;
  }
  return '';
}

function main(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i += 2) {
    const [k, v] = [argv[i], argv[i + 1]];
    if (!['--from', '--to', '--feature'].includes(k) || v === undefined || v === '') throw new Error(`usage: story-suites.mjs --from <sha> --to <sha> [--feature <rel-dir>] (got '${k}')`);
    opts[k.slice(2)] = v;
  }
  if (!opts.from || !opts.to) throw new Error('usage: story-suites.mjs --from <sha> --to <sha> [--feature <rel-dir>]');
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const top = git('rev-parse', '--show-toplevel').trim();
  for (const rev of [opts.from, opts.to]) git('rev-parse', '--verify', '--quiet', `${rev}^{commit}`);
  const lines = git('-C', top, 'diff', '--name-status', '--no-renames', '-z', opts.from, opts.to, '--').split('\0');
  const paths = [];
  const deleted = [];
  for (let i = 0; i + 1 < lines.length; i += 2) {
    const [status, path] = [lines[i], lines[i + 1]];
    paths.push(path);
    if (status === 'D') deleted.push(path);
  }
  const feature = opts.feature?.replace(/\/+$/, '');
  const keep = (p) => !feature || !(p === feature || p.startsWith(`${feature}/`));
  const testPathspec = configValue(top, 'test_pathspec').split(/\s+/).filter(Boolean);
  return select(paths.filter(keep), { testPathspec, deleted: deleted.filter(keep) });
}

if (process.argv[1] && realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1])) {
  try {
    process.stdout.write(`${JSON.stringify(main(process.argv.slice(2)))}\n`);
  } catch (e) {
    process.stderr.write(`story-suites: ${String(e.stderr || e.message).trim()}\n`);
    process.exit(2);
  }
}
