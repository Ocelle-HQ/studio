#!/usr/bin/env node
// Suite selection for the story flow (specs/014 plan D4, contracts/story-suites.md, data-model.md "Selection"; FR-008).
// The one place the path-to-suite mapping lives. A suite is selected when it owns a changed path; a changed shared
// input selects every suite. A suite whose tests merely read a changed path it does not own is not selected: the
// selection covers the phase's own tests, and CI is the regression gate for the rest (PLAN-FRESH-1-004 b).
// It also holds FR-016's rule for Rust compile-red on base (compileRed) and the combination of the per-suite rules
// (countBase), which tdd-check.sh applies to the final-tests-on-base run (plan D12, O5 a).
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

// ---- FR-016: Rust compile-red on base (plan D12, contracts/story-suites.md, exit-mapping.md) ----
// The cargo test paths of test_pathspec: the only files a counted build error may sit in.
export const CARGO_TEST_PATHS = [/^crates\/[^/]+\/tests\//, /^apps\/[^/]+\/src-tauri\/tests\//, /^apps\/dashboard\/server\/tests\//];
// The unresolved-item codes FR-016 accepts (operator scope amendment, 2026-12-21).
export const UNRESOLVED_ITEM_CODES = ['E0425', 'E0412', 'E0433', 'E0599', 'E0432'];
const isCargoTest = (p) => typeof p === 'string' && CARGO_TEST_PATHS.some((re) => re.test(p));
// A worktree-relative path as it may appear in a reason; anything else (absolute, outside the worktree, not a string)
// is shown as null, so no path outside the worktree reaches tdd-check.json (constitution VII).
const isRel = (p) => typeof p === 'string' && p !== '' && !p.startsWith('/') && !/^[A-Za-z]:[\\/]/.test(p) && !p.split('/').includes('..');
const shown = (p) => (isRel(p) ? p : 'null');
const list = (x) => (Array.isArray(x) ? x : []);

/**
 * FR-016's conditions for the cargo suite of the final-tests-on-base run (plan D12).
 * @param {object|null} base the base run's result file ({suites:{cargo:{exit, build_errors[], unattributed, orphan_tests[]}}})
 * @param {object|null} scaffold the scaffold run's result file, or null when the phase has no scaffold.sha
 * @param {string[]} overlaid the overlaid paths (STORY_TEST_OVERLAY)
 * @param {{bins: {package: string, name: string}[], packages: {name: string, dir: string}[]}} added bin targets and
 *   workspace member packages present at HEAD and not at base (cargo metadata)
 * @returns {{accepted: boolean, reason: string}}
 */
export function compileRed(base, scaffold, overlaid, added) {
  const no = (why) => ({ accepted: false, reason: `cargo: ${why}` });
  const cargo = base?.suites?.cargo;
  if (!cargo || cargo.exit !== 2) return no(`the base run's cargo suite gave ${cargo ? cargo.exit : 'no result'}, not 2`);
  const over = new Set(list(overlaid));
  const errors = list(cargo.build_errors);
  const orphans = list(cargo.orphan_tests);
  const bins = list(added?.bins);
  const packages = list(added?.packages);
  if (!(cargo.unattributed === 0 || cargo.unattributed === undefined)) {
    return no(`${cargo.unattributed} error(s) without a code or a primary span (a syntax error, for example), or a failure no compiler message explains (unattributed)`);
  }
  if (!errors.length && !orphans.length) return no('exit 2 with no recorded build error and no orphan test (a failure FR-016 does not cover)');
  // Conditions 1 and 2: every error's files are overlaid cargo test files, every code an unresolved-item code or a
  // CARGO_BIN_EXE_<name> error for a bin target the phase adds to the same package.
  const counted = [];
  for (const e of errors) {
    const files = list(e?.files);
    if (!files.length) return no(`an error${e?.code ? ` ${e.code}` : ''} with no file`);
    for (const f of files) {
      if (!isRel(f) || !isCargoTest(f) || !over.has(f)) return no(`error ${e.code ?? (e.bin_exe ? `CARGO_BIN_EXE_${e.bin_exe}` : 'without a code')} located in ${shown(f)}, not an overlaid cargo test file`);
    }
    if (e.code === null && typeof e.bin_exe === 'string') {
      if (!bins.some((b) => b?.package === e.package && b?.name === e.bin_exe)) {
        return no(`CARGO_BIN_EXE_${e.bin_exe} in ${files.map(shown).join(', ')}: no bin target ${e.bin_exe} of package ${e.package} was added between base and HEAD (it exists on base, or HEAD does not have it)`);
      }
      counted.push(`CARGO_BIN_EXE_${e.bin_exe} in ${files.join(', ')}`);
    } else if (UNRESOLVED_ITEM_CODES.includes(e.code)) {
      counted.push(`${e.code} in ${files.join(', ')}`);
    } else {
      return no(`error ${e.code ?? 'without a code'} in ${files.map(shown).join(', ')} is not an unresolved-item code (${UNRESOLVED_ITEM_CODES.join(', ')})`);
    }
    if (!list(e.targets).length) return no(`error ${e.code ?? e.bin_exe} in ${files.join(', ')} names no test target`);
  }
  for (const f of orphans) {
    if (!isRel(f) || !isCargoTest(f) || !over.has(f)) return no(`orphan test ${shown(f)} is not an overlaid cargo test file`);
  }
  // Condition 3 (per test binary, PLAN-FRESH-2-004 b) and 5 (amendment 5).
  const sc = scaffold?.suites?.cargo;
  const name = orphans.length && !errors.length ? orphans.map(shown).join(', ') : null;
  if (!scaffold) return no(`no scaffold.sha: the scaffold run gives no assertion red${name ? ` for ${name}` : ''}`);
  if (!sc || sc.exit !== 1) return no(`the scaffold run's cargo suite gave ${sc ? sc.exit : 'no result'}, not 1${name ? ` (${name})` : ''}`);
  const failed = list(sc.failed_binaries);
  const failedSrc = new Set(failed.map((b) => b?.src));
  for (const e of errors) {
    for (const t of list(e.targets)) {
      if (!isRel(t) || !failedSrc.has(t)) return no(`test target ${shown(t)} of error ${e.code ?? `CARGO_BIN_EXE_${e.bin_exe}`} does not fail on the scaffold (only another binary failed there)`);
    }
  }
  const roots = new Set(list(sc.test_targets).map((b) => b?.src));
  for (const f of orphans) {
    const pkg = packages.find((p) => typeof p?.dir === 'string' && f.startsWith(`${p.dir}/`));
    if (!pkg) return no(`${f}: not in a package the phase adds (no workspace member at HEAD that base lacks)`);
    const ok = roots.has(f) || failedSrc.has(f) ? failedSrc.has(f) : failed.some((b) => b?.package === pkg.name);
    if (!ok) return no(`${f}: its test binary does not fail on the scaffold`);
  }
  const reasons = [];
  if (counted.length) reasons.push(`rust compile-red: unresolved items in overlaid tests (${counted.join('; ')})`);
  if (orphans.length) reasons.push(`rust new package: overlaid tests of a package the phase adds (${orphans.join(', ')})`);
  return { accepted: true, reason: reasons.join('; ') };
}

/**
 * The counted exit of the final-tests-on-base run (plan D12 "Combining the rules", O5 a), for a raw exit of 2: 1 when
 * at least one suite gave 2, every suite that gave 2 is accepted by its own rule (`verdicts[<suite>]`; for a suite with
 * `tools`, such as mission-shell, each tool that gave 2 under `verdicts['<suite>.<tool>']`) and every other suite gave
 * 0 or 1; otherwise 2. Any `outside` entry keeps the run at 2 (R1-04), and so do no result file, no scaffold, and a
 * result in which no suite gave 2 (the raw 2 then came from outside the suites, for example an uncovered file). Every
 * reason is kept: a refusal for want of a scaffold still lists each rule's own reason (which names the files).
 * @returns {{exit: 1|2, reasons: string[]}} for 1 every accepted reason, for 2 every reason it stays 2
 */
export function countBase(base, scaffold, verdicts = {}) {
  const suites = base?.suites;
  if (!suites || typeof suites !== 'object' || !Object.keys(suites).length) return { exit: 2, reasons: ['no run result file with suites for the base run'] };
  const accepted = [];
  const refused = scaffold ? [] : ['no scaffold.sha: no rule counts an unusable base run as red without a scaffold run'];
  const judge = (key, label) => {
    const v = verdicts?.[key];
    if (v?.accepted === true) accepted.push(String(v.reason));
    else refused.push(v?.reason ? String(v.reason) : `${label}: gave 2 and no rule accepts it`);
  };
  for (const [id, s] of Object.entries(suites)) {
    const tools = s && typeof s.tools === 'object' && s.tools !== null ? Object.entries(s.tools) : [];
    const outside = [...list(s?.outside), ...tools.flatMap(([, t]) => list(t?.outside))];
    if (outside.length) refused.push(`${id}: ${outside.length} result entr${outside.length === 1 ? 'y' : 'ies'} outside the worktree (outside[])`);
    if (s?.exit === 0 || s?.exit === 1) continue;
    if (s?.exit !== 2) {
      refused.push(`${id}: no usable exit in the result file`);
    } else if (tools.length) {
      const two = tools.filter(([, t]) => t?.exit === 2);
      if (!two.length) refused.push(`${id}: gave 2 with no tool that gave 2`);
      for (const [tool, t] of tools) {
        if (t?.exit === 2) judge(`${id}.${tool}`, `${id} ${tool}`);
        else if (t?.exit !== 0 && t?.exit !== 1) refused.push(`${id} ${tool}: no usable exit in the result file`);
      }
    } else {
      judge(id, id);
    }
  }
  if (refused.length) return { exit: 2, reasons: refused };
  if (!accepted.length) return { exit: 2, reasons: ['no suite gave 2 in the result file: the run\'s 2 came from outside the suites'] };
  return { exit: 1, reasons: accepted };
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
