#!/usr/bin/env node
// Suite selection for the story flow (specs/014 plan D4, contracts/story-suites.md, data-model.md "Selection"; FR-008).
// The one place the path-to-suite mapping lives. A suite is selected when it owns a changed path; a changed shared
// input selects every non-browser suite. The browser projects (specs/032 plan D3: the mission-ui suite's `unit` and
// `perf`, mission-shell's `unit`) are selected only by their own package's test files and helpers while the transition
// flag BROWSER_SELECTS_SOURCE is false, and by any path of the package once it is true, never by a shared input alone
// (`browser`); for an unselected one `browser_not_selected` says why (source-only, or shared input only). A change
// under gates/ selects node and sets `gates`, so the node suite runs the gate self-tests (plan D11). A suite whose tests
// merely read a changed path it does not own is not selected: the selection covers the phase's own tests, and CI is
// the regression gate for the rest (PLAN-FRESH-1-004 b).
// It also holds FR-016's rule for Rust compile-red on base (compileRed), FR-018's rule for a missing relative module on
// base (moduleRed: Node, vitest `logic`, svelte-check TS2307 and, since specs/032 FR-018 and plan D7, the browser tools
// mission-ui `unit` and `perf`, mission-shell `unit` and the node suite's `gates` tool) and the combination of the
// per-suite rules (countBase), which tdd-check.sh applies to the final-tests-on-base run (plan D12, D14, O5 a).
//
//   node story-suites.mjs --from <sha> --to <sha> [--feature <rel-dir>]
//
// run in the main checkout, prints {"suites":[...],"uncovered":[...],"shared":[...],"browser":{"mission-ui":[...],
// "mission-shell":[...]},"browser_not_selected":[...],"gates":true|false} and exits 0,
// or 2 on a git or usage error (nothing printed on stdout). The paths are those changed between the two commits
// (renames as a deletion plus an addition), without the --feature directory's. test_pathspec comes from the story
// configuration (the installed copy first, then the source copy), as the flow reads it. The CLI always selects with
// the committed BROWSER_SELECTS_SOURCE: no option or environment variable changes it (ARCH-003).
// Every git it runs is the first of route-implementer.mjs's GIT_LOCATIONS that exists, never one found on PATH; a
// run with none of them refuses with exit 2 (a git error). cli(argv, { gitBin }) takes the git to run, for the tests.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GIT_LOCATIONS } from './route-implementer.mjs';

export const SUITES = ['node', 'contract', 'cargo', 'mission-shell', 'mission-ui'];
// Suites whose tools are browser projects (specs/032 plan D3): selected only by their own package's test files, never
// by a shared input alone; `owners()` never yields them.
export const BROWSER_SUITES = ['mission-ui'];

// The transition flag (specs/032 FR-012, plan D3, operator D-1): the only place it lives, and the default of select()'s
// browserSelectsSource parameter (which only the tests pass; cli() and story_select pass nothing). While it is false a
// browser project is selected only by its package's test files (browser test set); 031's phase 1 flips it to true,
// after #203 is on main (a precondition the operator holds; flipping early fails closed, plan R-05), and then any path
// of the package selects it too.
export const BROWSER_SELECTS_SOURCE = false;

// The gate self-tests the node suite's `gates` tool runs: gates/vitest.config.ts's include list (plan D11; a drift test
// in tooling/speckit/test/story-suites.test.mjs holds the two equal). A changed file it matches is covered.
export const GATES_INCLUDE = ['gates/*.selftest.ts'];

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
const MU = 'packages/mission-ui/';
// mission-ui's paths for the browser rules (plan D3): its own directory and the vendored design library it builds on.
const MU_PATHS = ['packages/mission-ui', 'vendor/ocelle'];
// The browser test sets (plan D3): mission-ui's every path under packages/mission-ui/test/ (test files and helpers);
// mission-shell `unit`'s every path under packages/mission-shell/test/ outside test/logic/ (the Node `logic` project's).
const inMissionUiTests = (path) => path.startsWith(`${MU}test/`);
const inMissionShellUnitTests = (path) => path.startsWith(`${MS}test/`) && !path.startsWith(`${MS}test/logic/`);
// A gate self-test that GATES_INCLUDE matches (a `*` matches within one path segment).
const GATES_RE = GATES_INCLUDE.map((g) => new RegExp(`^${g.split('*').map((x) => x.replace(/[.+^${}()|[\]\\?]/g, '\\$&')).join('[^/]*')}$`));
const isGateSelftest = (path) => GATES_RE.some((re) => re.test(path));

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
  } else if (path.endsWith('.test.mjs') || path.startsWith('scripts/') || path.startsWith('tooling/speckit/test/') || path.startsWith('gates/')) {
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
  if (isGateSelftest(path)) return 'node';
  if (/^(crates\/[^/]+|apps\/[^/]+\/src-tauri|apps\/dashboard\/server)\/tests\//.test(path)) return 'cargo';
  if (path.startsWith(`${MS}test/`)) return 'mission-shell';
  if (inMissionUiTests(path) && !path.endsWith('.spec.ts')) return 'mission-ui';
  return null;
}

/**
 * The selection for a set of changed paths (repository-relative, the feature directory already dropped).
 * @param {string[]} paths every path changed in the range, deletions included
 * @param {{testPathspec: string[], deleted?: string[], browserSelectsSource?: boolean}} options test_pathspec of the
 *   story configuration; `deleted` names the paths that no longer exist at the end of the range: they select their
 *   owners (and a browser project by path), but a deleted test file is never uncovered (it cannot run);
 *   `browserSelectsSource` is the transition flag, BROWSER_SELECTS_SOURCE unless a test passes it (plan D3 rule 3)
 * @returns {{suites: string[], uncovered: string[], shared: string[], browser: Record<string, string[]>,
 *   browser_not_selected: {package: string, reason: string}[], gates: boolean}}
 */
export function select(paths, { testPathspec = [], deleted = [], browserSelectsSource = BROWSER_SELECTS_SOURCE } = {}) {
  const specs = testPathspec.map(pathspecRegExp).filter(Boolean);
  const isTest = (p) => specs.some((re) => re.test(p));
  const gone = new Set(deleted);
  const chosen = new Set();
  const shared = [];
  const tests = [];
  // Per browser package (plan D3): whether a path selects its projects (rule 2 with the flag off: its browser test
  // set; rule 3 with the flag on: any of its paths), and whether one of its paths that is no test file changed (rule 5).
  const pkgs = [
    { name: 'mission-ui', tools: ['unit', 'perf'], paths: MU_PATHS, tests: inMissionUiTests, hit: false, source: false },
    { name: 'mission-shell', tools: ['unit'], paths: MISSION_SHELL_DIRS, tests: inMissionShellUnitTests, hit: false, source: false },
  ];
  let gates = false;
  for (const path of [...new Set(paths)].filter(Boolean)) {
    if (IGNORED_DIRS.some((d) => under(path, d))) continue;
    if (SHARED_FILES.has(path) || SHARED_DIRS.some((d) => under(path, d))) {
      shared.push(path);
      // A shared input selects every non-browser suite, never a browser project (plan D3 rule 4).
      for (const s of SUITES) if (!BROWSER_SUITES.includes(s)) chosen.add(s);
    }
    for (const s of owners(path)) chosen.add(s);
    // The gate self-tests (plan D11): any path under gates/ (owned by node above) sets gates.
    if (under(path, 'gates')) gates = true;
    for (const p of pkgs) {
      const mine = p.paths.some((d) => under(path, d));
      if (browserSelectsSource ? mine : p.tests(path)) p.hit = true;
      if (mine && !isTest(path)) p.source = true;
    }
    if (gone.has(path) || !isTest(path)) continue;
    tests.push(path);
  }
  const browser = Object.fromEntries(pkgs.map((p) => [p.name, p.hit ? [...p.tools] : []]));
  // mission-ui is in suites exactly when its browser projects are selected (rule 1, after rules 2 and 3); mission-shell
  // is already there (it owns every path of both packages).
  if (browser['mission-ui'].length) chosen.add('mission-ui');
  const notSelected = [];
  for (const p of pkgs) {
    if (p.hit) continue;
    if (p.source) notSelected.push({ package: p.name, reason: 'source-only' });
    else if (shared.length) notSelected.push({ package: p.name, reason: 'shared input only' });
  }
  const uncovered = tests.filter((p) => {
    const r = runnerOf(p);
    return r === null || !chosen.has(r);
  });
  return { suites: SUITES.filter((s) => chosen.has(s)), uncovered, shared, browser, browser_not_selected: notSelected, gates };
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
 * `tools` only, such as mission-shell, each tool that gave 2 under `verdicts['<suite>.<tool>']`; for a suite with its
 * own `files` and `tools`, such as node with the gates tool, specs/032 plan D11, its files part under `<suite>` when it
 * gave 2 (`files_exit`, else the worst file; unknown counts as 2, and a files part of 2 with no file at 2 is refused)
 * and each tool that gave 2 under `<suite>.<tool>`, every part that gave 2 accepted) and every other suite
 * gave 0 or 1; otherwise 2. Any `outside` entry keeps the run at 2 (R1-04), and so do no result file, no scaffold, and a
 * result in which no suite gave 2 (the raw 2 then came from outside the suites, for example an uncovered file). Every
 * reason is kept: a refusal for want of a scaffold still lists each rule's own reason (which names the files).
 * @returns {{exit: 1|2, reasons: string[]}} for 1 every accepted reason, for 2 every reason it stays 2
 */
// The suites whose result has tools only, no files part of their own (mission-shell, mission-ui). Any other suite with
// tools, such as node with the gates tool, has a files part that is judged on its own (plan D11, review R1-01).
const TOOLS_ONLY = new Set(['mission-shell', 'mission-ui']);
// A browser tool record's `cause` (specs/032 plan D12): null when the run's report was read; `timeout` when the run
// reached its bound and was ended, its report and record not read. countBase and moduleRed refuse any tool record with
// a cause, so a timed-out tool is never red evidence, whatever a verdict says.
const causeWhy = (t) => (t?.cause === undefined || t?.cause === null ? null
  : t.cause === 'timeout' ? 'the run ended at its bound (cause timeout), so its report was not read'
    : `the tool record has cause ${JSON.stringify(t.cause)}`);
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
    } else if (tools.length && !TOOLS_ONLY.has(id)) {
      // Files and tools (plan D11): each part that gave 2 is judged under its own key. The files part's own exit is
      // `files_exit` (the runner records it beside the tool), else the worst file entry; with neither it is not known
      // to be 0 or 1, so it counts as 2. A files part of 2 with no file entry at 2 (no files ran, or no result from
      // the suite's mapping) is refused: no file rule can judge it, and no tool verdict covers it (review R1-01).
      const files = s.files && typeof s.files === 'object' ? Object.values(s.files) : [];
      for (const e of files) if (![0, 1, 2].includes(e?.exit)) { refused.push(`${id}: a file with no usable exit in the result file`); break; }
      const fileTwo = files.some((e) => e?.exit === 2);
      const recorded = s.files_exit;
      if (recorded !== undefined && ![0, 1, 2].includes(recorded)) refused.push(`${id}: the files part has no usable exit (files_exit) in the result file`);
      const derived = files.length ? Math.max(...files.map((e) => ([0, 1, 2].includes(e?.exit) ? e.exit : 2))) : 2;
      const filesExit = [0, 1, 2].includes(recorded) ? recorded : derived;
      const filesTwo = fileTwo || filesExit === 2;
      const toolsTwo = tools.some(([, t]) => t?.exit === 2);
      if (!filesTwo && !toolsTwo) refused.push(`${id}: gave 2 with no file and no tool that gave 2`);
      if (filesTwo && !fileTwo) refused.push(`${id}: the files part gave 2 with no file that gave 2 (${files.length ? 'no file entry at 2' : 'no file entries in the result file'}); a tool verdict does not cover it`);
      else if (filesTwo) judge(id, id);
      for (const [tool, t] of tools) {
        if (t?.exit === 2 && causeWhy(t)) refused.push(`${id} ${tool}: ${causeWhy(t)}`);
        else if (t?.exit === 2) judge(`${id}.${tool}`, `${id} ${tool}`);
        else if (t?.exit !== 0 && t?.exit !== 1) refused.push(`${id} ${tool}: no usable exit in the result file`);
      }
    } else if (tools.length) {
      const two = tools.filter(([, t]) => t?.exit === 2);
      if (!two.length) refused.push(`${id}: gave 2 with no tool that gave 2`);
      for (const [tool, t] of tools) {
        if (t?.exit === 2 && causeWhy(t)) refused.push(`${id} ${tool}: ${causeWhy(t)}`);
        else if (t?.exit === 2) judge(`${id}.${tool}`, `${id} ${tool}`);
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

// ---- FR-018: missing relative module on base (plan D14, contracts/story-suites.md, exit-mapping.md) ----
// Operator scope amendments 2 (ii) and 3, answers O3 (a) and O5 (a).
export const MODULE_REASON = 'missing relative module in overlaid tests';
const MS_TEST = 'packages/mission-shell/test/';
const MS_LOGIC = /^packages\/mission-shell\/test\/logic\/.+\.test\.ts$/;
const isRelSpec = (s) => typeof s === 'string' && /^(\.{1,2}(\/|$)|\/|file:)/.test(s);
// A specifier as it may appear in a reason: a path specifier (`/…`, `file:`) could name a place outside the worktree.
const shownSpec = (s) => (typeof s !== 'string' ? 'null' : /^(\/|file:|[A-Za-z]:)/.test(s) ? '<path specifier>' : s);

// The per-file part of FR-018 for one suite or tool: every file that gave 2 has exactly the signal module-not-found
// and module errors that `check` accepts (conditions 1 and 2); `scaffoldOk` then judges condition 3 per file.
function judgeModuleFiles(label, entry, { pre = [], check, scaffold, scaffoldOk }) {
  const no = (why) => ({ accepted: false, reason: `${label}: ${why}` });
  const outside = list(entry?.outside);
  if (outside.length) return no(`${outside.length} result entr${outside.length === 1 ? 'y' : 'ies'} outside the worktree (outside[])`);
  for (const why of pre) if (why) return no(why);
  const files = entry?.files && typeof entry.files === 'object' ? Object.entries(entry.files) : [];
  for (const [f, e] of files) if (![0, 1, 2].includes(e?.exit)) return no(`${shown(f)}: no usable exit in the result file`);
  const two = files.filter(([, e]) => e.exit === 2);
  if (!two.length) return no('gave 2 with no file that gave 2 (a failure FR-018 does not cover)');
  const counted = [];
  for (const [f, e] of two) {
    if (!isRel(f)) return no(`${shown(f)}: not a worktree-relative file`);
    const signals = list(e.signals);
    if (!(signals.length === 1 && signals[0] === 'module-not-found')) return no(`${f}: signals ${signals.join(', ') || 'none'}, not module-not-found alone`);
    const errors = list(e.module_errors);
    if (!errors.length) return no(`${f}: module-not-found with no module error recorded (no hook record, or a message that names no specifier and importer)`);
    for (const m of errors) {
      if (!isRelSpec(m?.specifier)) return no(`${f}: specifier ${shownSpec(m?.specifier)} is a bare package, not a relative module or a path`);
      const why = check(f, m);
      if (why) return no(why);
      counted.push(`${f} imports ${shownSpec(m.specifier)}`);
    }
  }
  if (!scaffold) return no(`no scaffold.sha: the scaffold run gives no assertion red for ${two.map(([f]) => f).join(', ')}`);
  for (const [f] of two) {
    const why = scaffoldOk(f);
    if (why) return no(why);
  }
  return { accepted: true, reason: `${MODULE_REASON} (${label}: ${counted.join('; ')})` };
}

// A vitest tool's `unhandled` (FR-018 condition 4): an array, and empty. A missing or non-array value fails closed.
function unhandledWhy(tool, rec) {
  if (!Array.isArray(rec?.unhandled)) return `${tool}.unhandled is missing or not an array in the result file (the run's unhandled errors are unknown)`;
  return rec.unhandled.length ? `${rec.unhandled.length} unhandled error(s) in the vitest run (${tool}.unhandled[])` : null;
}

// The vitest tools specs/032 FR-018 adds (plan D7), keyed as countBase keys them. `dir` is the tool's working
// directory, worktree-relative: the package directory for the browser tools, the repository root ('') for gates,
// which gates/vitest.config.ts also sets as vite's root.
const MU_TEST = /^packages\/mission-ui\/test\/.+\.test\.ts$/;
const MS_UNIT_TEST = /^packages\/mission-shell\/test\/(?!logic\/).+\.test\.ts$/;
const VITEST_TOOLS = [
  { key: 'mission-ui.unit', suite: 'mission-ui', tool: 'unit', dir: 'packages/mission-ui', browser: true, isTest: (f) => MU_TEST.test(f), kind: 'packages/mission-ui/test/**/*.test.ts' },
  { key: 'mission-ui.perf', suite: 'mission-ui', tool: 'perf', dir: 'packages/mission-ui', browser: true, isTest: (f) => MU_TEST.test(f), kind: 'packages/mission-ui/test/**/*.test.ts' },
  { key: 'mission-shell.unit', suite: 'mission-shell', tool: 'unit', dir: 'packages/mission-shell', browser: true, isTest: (f) => MS_UNIT_TEST.test(f), kind: 'packages/mission-shell/test/**/*.test.ts (outside test/logic/)' },
  { key: 'node.gates', suite: 'node', tool: 'gates', dir: '', browser: false, isTest: isGateSelftest, kind: GATES_INCLUDE.join(', ') },
];
// An import error's importer as a worktree-relative path (plan D7): vite writes it relative to the tool's working
// directory, and the runner may already have made it worktree-relative. A path inside `dir` is taken as
// worktree-relative; any other relative path is joined to `dir`. Either is normalised (`./`, `a/../`). An absolute
// path, a `file:` URL or a path that leaves the worktree is null, so it never matches a test file.
function importerAt(importer, dir) {
  if (typeof importer !== 'string' || importer === '' || /^(\/|file:|[A-Za-z]:[\\/])/.test(importer)) return null;
  const n = posix.normalize(importer);
  const joined = !dir || n === dir || n.startsWith(`${dir}/`) ? n : posix.normalize(`${dir}/${n}`);
  return joined !== '.' && isRel(joined) ? joined : null;
}

// FR-018 condition 2 for vitest and svelte-check: the TypeScript candidates of a specifier, none at base, one at HEAD.
function candidatesWhy(f, m, exists) {
  const cands = list(m.candidates).filter(isRel);
  const atBase = cands.find((c) => exists('base', c));
  if (atBase) return `${f}: ${shownSpec(m.specifier)}: candidate ${atBase} exists at base already`;
  if (!cands.some((c) => exists('head', c))) return `${f}: no candidate of ${shownSpec(m.specifier)} exists at HEAD (${cands.join(', ') || 'none inside the worktree'})`;
  return null;
}

/**
 * FR-018's rule for the final-tests-on-base run (plan D14): a missing relative module the phase adds, imported by an
 * overlaid test, counts as red when the scaffold run gives the same file an assertion red.
 * @param {object|null} base the base run's result file (per-file `node`/`contract` entries, mission-shell `tools`)
 * @param {object|null} scaffold the scaffold run's result file, or null when the phase has no scaffold.sha
 * @param {string[]} overlaid the overlaid paths (STORY_TEST_OVERLAY)
 * @param {(commit: 'base'|'head'|'scaffold', path: string) => boolean} existsAt whether a worktree-relative file exists
 *   in that commit's tree (tdd-check.sh backs it with git cat-file on the base, HEAD and scaffold commits)
 * @returns {Record<string, {accepted: boolean, reason: string}>} one verdict per suite or tool that gave 2, under
 *   countBase's keys: `node`, `contract`, `mission-shell.logic`, `mission-shell.svelte_check` and (specs/032 FR-018,
 *   plan D7) `mission-ui.unit`, `mission-ui.perf`, `mission-shell.unit`, `node.gates`
 */
export function moduleRed(base, scaffold, overlaid, existsAt) {
  const over = new Set(list(overlaid));
  const exists = (commit, p) => isRel(p) && typeof existsAt === 'function' && existsAt(commit, p) === true;
  const suites = base?.suites && typeof base.suites === 'object' ? base.suites : {};
  const out = {};
  // Node (`node`, `contract`): the error in the test file's own process, for an import in an overlaid test file;
  // the resolved file absent at base and present at HEAD; that file exit 1 on the scaffold.
  for (const id of ['node', 'contract']) {
    const s = suites[id];
    if (s?.exit !== 2) continue;
    const sc = scaffold?.suites?.[id];
    out[id] = judgeModuleFiles(id, s, {
      check: (f, m) => {
        if (!isRel(m.importer) || !over.has(m.importer)) return `${f}: the error is raised for an import in ${shown(m.importer)}, not in an overlaid test file`;
        if (m.own_process !== true) return `${f}: the error is raised in a child process the test starts (own_process false), not in the test file's own process`;
        if (!isRel(m.resolved)) return `${f}: ${shownSpec(m.specifier)} resolves to null (outside the worktree)`;
        if (exists('base', m.resolved)) return `${f}: ${m.resolved} exists at base already`;
        if (!exists('head', m.resolved)) return `${f}: ${m.resolved} does not exist at HEAD`;
        return null;
      },
      scaffold,
      scaffoldOk: (f) => {
        const e = sc?.files?.[f];
        if (e?.exit === 1) return null;
        const errs = list(s.files[f].module_errors).filter((m) => isRel(m.resolved) && !exists('scaffold', m.resolved)).map((m) => m.resolved);
        return `${f} gives ${e ? e.exit : 'no result'} on the scaffold, not 1${errs.length ? ` (${errs.join(', ')} not in the scaffold)` : ''}`;
      },
    });
  }
  const ms = suites['mission-shell'];
  const tools = ms?.tools && typeof ms.tools === 'object' ? ms.tools : {};
  const sms = scaffold?.suites?.['mission-shell'];
  // vitest `logic`: an overlaid test/logic/**/*.test.ts whose import error names it as importer; a candidate at HEAD
  // and none at base; no unhandled error in the run (a missing or non-array `unhandled` is refused, specs/032 D7); the
  // file a failed assertion and no file-level error on the scaffold (its entry exit 1).
  if (ms?.exit === 2 && tools.logic?.exit === 2) {
    out['mission-shell.logic'] = judgeModuleFiles('mission-shell logic', tools.logic, {
      pre: [unhandledWhy('logic', tools.logic)],
      check: (f, m) => {
        if (!MS_LOGIC.test(f) || !over.has(f)) return `${f}: not an overlaid test/logic/**/*.test.ts file`;
        if (m.importer !== f) return `${f}: the import error names ${shown(m.importer)} as importer, not the test file`;
        return candidatesWhy(f, m, exists);
      },
      scaffold,
      scaffoldOk: (f) => {
        const e = sms?.tools?.logic?.files?.[f];
        return e?.exit === 1 ? null : `${f} has no failed assertion without a file-level error on the scaffold (logic gives ${e ? e.exit : 'no result'})`;
      },
    });
  }
  // svelte-check TS2307 (O3 a): an overlaid file under mission-shell test/**; a candidate at HEAD and none at base; no
  // tool-level problem; on the scaffold the mission-shell suite 1 and the file red (a failed vitest assertion in it,
  // `logic` or, for a `unit` test file, `unit` (specs/032 FR-018), or a svelte-check entry of exit 1 for it).
  if (ms?.exit === 2 && tools.svelte_check?.exit === 2) {
    const problems = list(tools.svelte_check.problems);
    out['mission-shell.svelte_check'] = judgeModuleFiles('mission-shell svelte_check', tools.svelte_check, {
      pre: [problems.length ? `tool-level problem(s): ${problems.map(String).join('; ')}` : null],
      check: (f, m) => {
        if (!f.startsWith(MS_TEST) || !over.has(f)) return `${f}: not an overlaid file under ${MS_TEST}`;
        if (m.importer !== f) return `${f}: the diagnostic's importer ${shown(m.importer)} is not the file`;
        return candidatesWhy(f, m, exists);
      },
      scaffold,
      scaffoldOk: (f) => {
        if (sms?.exit !== 1) return `the scaffold run's mission-shell suite gave ${sms ? sms.exit : 'no result'}, not 1`;
        const red = ['logic', 'unit', 'svelte_check'].some((t) => sms.tools?.[t]?.files?.[f]?.exit === 1);
        return red ? null : `${f} is not red on the scaffold (no failed assertion and no test-located diagnostic in it)`;
      },
    });
  }
  // The browser tools and the gate self-tests (specs/032 FR-018, plan D7): the same conditions as `logic`, per tool.
  // The file is an overlaid test file of that tool; the import error's importer, normalised to the worktree from the
  // tool's working directory, is the file; a candidate at HEAD and none at base; the tool record has no cause (a
  // timed-out run is never evidence), an `unhandled` array that is empty and a `files` object; for a browser tool the
  // browser started with no cause; on the scaffold the file a failed assertion with no file-level error (exit 1).
  for (const t of VITEST_TOOLS) {
    const s = suites[t.suite];
    const rec = s?.tools && typeof s.tools === 'object' ? s.tools[t.tool] : undefined;
    if (s?.exit !== 2 || rec?.exit !== 2) continue;
    const label = `${t.suite} ${t.tool}`;
    const browser = s.browser;
    out[t.key] = judgeModuleFiles(label, rec, {
      pre: [
        causeWhy(rec),
        t.browser && browser?.started !== true ? 'the browser did not start (browser.started is not true)' : null,
        t.browser && browser?.started === true && browser.cause !== null && browser.cause !== undefined ? `the browser cause is ${JSON.stringify(browser.cause)}` : null,
        unhandledWhy(t.tool, rec),
        rec.files === null || typeof rec.files !== 'object' || Array.isArray(rec.files) ? `${t.tool}.files is not an object in the result file` : null,
      ],
      check: (f, m) => {
        if (!t.isTest(f) || !over.has(f)) return `${f}: not an overlaid ${t.kind} file`;
        const importer = importerAt(m.importer, t.dir);
        if (importer !== f) return `${f}: the import error names ${shown(importer)} as importer, not the test file`;
        return candidatesWhy(f, m, exists);
      },
      scaffold,
      scaffoldOk: (f) => {
        const e = scaffold?.suites?.[t.suite]?.tools?.[t.tool]?.files?.[f];
        return e?.exit === 1 ? null : `${f} has no failed assertion without a file-level error on the scaffold (${t.tool} gives ${e ? e.exit : 'no result'})`;
      },
    });
  }
  return out;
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

function main(argv, gitBin) {
  const opts = {};
  for (let i = 0; i < argv.length; i += 2) {
    const [k, v] = [argv[i], argv[i + 1]];
    if (!['--from', '--to', '--feature'].includes(k) || v === undefined || v === '') throw new Error(`usage: story-suites.mjs --from <sha> --to <sha> [--feature <rel-dir>] (got '${k}')`);
    opts[k.slice(2)] = v;
  }
  if (!opts.from || !opts.to) throw new Error('usage: story-suites.mjs --from <sha> --to <sha> [--feature <rel-dir>]');
  if (!gitBin) throw new Error(`git not found in ${GIT_LOCATIONS.map((p) => dirname(p)).join(', ')}`);
  const git = (...args) => execFileSync(gitBin, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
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
  // Trailing slashes are trimmed by index, not with /\/+$/, which backtracks quadratically on a long inner slash run.
  let end = opts.feature?.length ?? 0;
  while (end > 0 && opts.feature[end - 1] === '/') end -= 1;
  const feature = opts.feature?.slice(0, end);
  const keep = (p) => !feature || !(p === feature || p.startsWith(`${feature}/`));
  const testPathspec = configValue(top, 'test_pathspec').split(/\s+/).filter(Boolean);
  return select(paths.filter(keep), { testPathspec, deleted: deleted.filter(keep) });
}

/**
 * Runs one command line: prints the selection and returns, or writes the error and exits 2. Exported for the tests,
 * which pass the git to run.
 * @param {string[]} argv
 * @param {{ gitBin?: string | null }} [opts]  gitBin: the git to run (null = none found in the fixed locations)
 */
export function cli(argv, { gitBin = GIT_LOCATIONS.find((loc) => existsSync(loc)) ?? null } = {}) {
  try {
    process.stdout.write(`${JSON.stringify(main(argv, gitBin))}\n`);
  } catch (e) {
    process.stderr.write(`story-suites: ${String(e.stderr || e.message).trim()}\n`);
    process.exit(2);
  }
}

// Run as a script only when argv[1] is this file; under node -e argv[1] is the first argument, which may name nothing.
const invoked = () => {
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
};
if (process.argv[1] && invoked()) cli(process.argv.slice(2));
