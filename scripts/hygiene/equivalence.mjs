#!/usr/bin/env node
// Scanner equivalence tool (specs/028-hygiene-leg-cpu, contracts/equivalence-cli.md, plan D4, D8). A repository tool,
// not a test file and never part of a ciCommand. It runs a baseline scanner and a new scanner on the same trees,
// modes and scan environment and compares their stdout byte for byte and their exit status.
//   record  --baseline <rev> [--out <file>] [--force] [--fixtures <module>]
//   compare --baseline <rev> [--evidence <file>] [--control <rule>]
//           [--tree <dir>]... [--baseline-scanner <dir>] [--new-scanner <dir>] [--fixtures <module>]
// Exit: 0 same (record: written), 1 a difference (or a control that changed nothing), 2 a tool error.
// Every scanner spawn gets an explicit environment (PATH, HOME, git config isolation, HYGIENE_* per case or empty);
// nothing it writes holds an absolute path or the OS username. Node built-ins and the scanner's own modules only.
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync,
} from 'node:fs';
import { tmpdir, userInfo } from 'node:os';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const COUNT_LINE = /^hygiene: \d+ finding\(s\)$/;
const HYGIENE_VARS = ['HYGIENE_FORBIDDEN_NAMES', 'HYGIENE_PRIVATE_REPOS'];

class ToolError extends Error {}

const temps = [];
const worktrees = [];
function cleanup() {
  for (const wt of worktrees.splice(0)) {
    spawnSync('git', ['worktree', 'remove', '--force', wt], { cwd: ROOT, stdio: 'ignore' }); // NOSONAR S4036: PATH trusted as for node
  }
  spawnSync('git', ['worktree', 'prune'], { cwd: ROOT, stdio: 'ignore' }); // NOSONAR S4036: PATH trusted as for node
  for (const d of temps.splice(0)) rmSync(d, { recursive: true, force: true });
}
const tempDir = (prefix) => {
  const d = realpathSync(mkdtempSync(join(tmpdir(), prefix)));
  temps.push(d);
  return d;
};

function parseArgs(argv) {
  const [mode, ...rest] = argv;
  if (mode !== 'record' && mode !== 'compare') throw new ToolError('the first argument must be record or compare');
  const opts = { mode, trees: [], force: false };
  for (let i = 0; i < rest.length; i += 1) {
    const a = rest[i];
    const value = () => {
      const v = rest[(i += 1)];
      if (v === undefined) throw new ToolError(`${a} needs a value`);
      return v;
    };
    if (a === '--baseline') opts.baseline = value();
    else if (a === '--fixtures') opts.fixtures = value();
    else if (mode === 'record' && a === '--out') opts.out = value();
    else if (mode === 'record' && a === '--force') opts.force = true;
    else if (mode === 'compare' && a === '--evidence') opts.evidence = value();
    else if (mode === 'compare' && a === '--control') opts.control = value();
    else if (mode === 'compare' && a === '--tree') opts.trees.push(value());
    else if (mode === 'compare' && a === '--baseline-scanner') opts.baselineScanner = value();
    else if (mode === 'compare' && a === '--new-scanner') opts.newScanner = value();
    else throw new ToolError(`unknown argument ${a}`);
  }
  if (mode === 'record' && !opts.baseline) throw new ToolError('record needs --baseline <rev>');
  if (mode === 'compare' && !opts.baseline && !opts.baselineScanner) throw new ToolError('compare needs --baseline <rev> or --baseline-scanner <dir>');
  return opts;
}

// git is resolved from PATH, the same trust boundary as the node binary that runs this tool.
const git = (args, opts = {}) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 30, ...opts }); // NOSONAR S4036: PATH trusted as for node

function revision(rev) {
  try {
    return git(['rev-parse', '--verify', '--quiet', `${rev}^{commit}`], { stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    throw new ToolError(`not a revision: ${rev}`);
  }
}

/** node_modules beside a scanner directory, so its dynamic import('yaml') resolves as in the checkout. */
function linkModules(base) {
  const nm = join(ROOT, 'node_modules');
  if (existsSync(nm)) symlinkSync(nm, join(base, 'node_modules'), 'dir');
}

/** `scripts/` of `sha`, extracted with git archive; returns the scanner directory (the extracted scripts/). */
function extractScanner(sha) {
  const base = tempDir('equivalence-baseline-');
  const tar = execFileSync('git', ['archive', '--format=tar', sha, 'scripts'], { cwd: ROOT, maxBuffer: 1 << 30 }); // NOSONAR S4036: PATH trusted as for node
  execFileSync('tar', ['-x', '-C', base], { input: tar, stdio: ['pipe', 'ignore', 'ignore'] }); // NOSONAR S4036: PATH trusted as for node
  linkModules(base);
  return join(base, 'scripts');
}

const gitBlob = (buf) => createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex'); // NOSONAR S4790: git blob object id is SHA-1 by definition; not a security use
const digest = (text) => `sha256:${createHash('sha256').update(text).digest('hex')}`;

let fixtureLib;
async function lib() {
  fixtureLib ??= await import(pathToFileURL(join(ROOT, 'scripts', 'hygiene', 'equivalence-fixtures.mjs')).href);
  return fixtureLib;
}

/** The blob ids of every module of the scanner's module set, as loaded from `scannerDir`. */
async function blobs(scannerDir) {
  const { moduleSet } = await lib();
  return moduleSet(scannerDir).map((path) => ({ path, blob: gitBlob(readFileSync(join(scannerDir, path.slice('scripts/'.length)))) }));
}

function spawnEnv(caseEnv, gitGlobal) {
  const env = { PATH: process.env.PATH ?? '', HOME: process.env.HOME ?? '', GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: gitGlobal };
  for (const k of HYGIENE_VARS) env[k] = caseEnv?.[k] ?? '';
  return env;
}

function scan(scannerDir, argv, cwd, env) {
  const r = spawnSync(process.execPath, [join(scannerDir, 'check-hygiene.mjs'), ...argv], { cwd, env, encoding: 'utf8', maxBuffer: 1 << 30 });
  if (r.error) throw new ToolError(`the scanner could not run: ${r.error.code ?? r.error.message}`);
  return { stdout: r.stdout ?? '', exit: r.status ?? -1 };
}

const countLine = (stdout) => stdout.replace(/\n$/, '').split('\n').at(-1) ?? '';

async function loadFixtures(spec) {
  const path = spec ? resolve(spec) : join(ROOT, 'scripts', 'hygiene', 'equivalence-fixtures.mjs');
  const mod = await import(pathToFileURL(path).href);
  if (typeof mod.buildFixtures !== 'function') throw new ToolError('the fixtures module exports no buildFixtures(dir)');
  return mod;
}

/** JSON with `/` and `-` of every CLI stdout written as unicode escapes; JSON.parse gives back the exact bytes. */
function expectedJson(doc) {
  const text = JSON.stringify(doc, null, 2);
  return `${text.replace(/("stdout": )("(?:[^"\\]|\\.)*")/g, (_, key, str) => key + str.replace(/\//g, '\\u002f').replace(/-/g, '\\u002d'))}\n`;
}

async function record(opts) {
  const fixtures = await loadFixtures(opts.fixtures);
  const out = resolve(opts.out ?? fixtures.expectedFile ?? join(ROOT, 'scripts', 'hygiene', 'fixtures', 'equivalence-expected.json'));
  if (existsSync(out) && !opts.force) throw new ToolError(`${relative(process.cwd(), out)} exists; pass --force to overwrite it`);
  const sha = revision(opts.baseline);
  const scanner = extractScanner(sha);
  const work = tempDir('equivalence-fixtures-');
  const gitGlobal = join(work, 'gitconfig');
  writeFileSync(gitGlobal, '');
  const built = fixtures.buildFixtures(join(work, 'trees'));
  const cli = built.cli.map((c) => {
    const r = scan(scanner, c.argv, join(work, 'trees', c.fixture), spawnEnv(c.env, gitGlobal));
    if (![0, 1, 2].includes(r.exit)) throw new ToolError(`fixture ${c.fixture} ${c.mode}: the scanner exited ${r.exit}`);
    return { fixture: c.fixture, mode: c.mode, argv: c.argv, stdout: r.stdout, exit: r.exit };
  });
  const { scanText } = await import(pathToFileURL(join(scanner, 'hygiene', 'rules.mjs')).href);
  const inProcess = built.inProcess.map((p) => ({ fixture: p.fixture, options: p.options, findings: scanText(p.file, p.text, p.options) }));
  const doc = { baseline: { revision: sha, scanner: await blobs(scanner) }, in_process: inProcess, cli };
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, expectedJson(doc));
  console.log(`equivalence: recorded ${cli.length} CLI and ${inProcess.length} in-process case(s) from ${sha.slice(0, 12)}`);
  return 0;
}

/** A checkout of HEAD with the working tree's untracked, not ignored files copied in. */
function checkout(label) {
  const base = tempDir(`equivalence-${label}-`);
  const wt = join(base, 'wt');
  git(['worktree', 'add', '--quiet', '--detach', wt, 'HEAD'], { stdio: ['ignore', 'ignore', 'pipe'] });
  worktrees.push(wt);
  for (const f of git(['ls-files', '-o', '--exclude-standard', '-z']).split('\0').filter(Boolean)) {
    mkdirSync(dirname(join(wt, f)), { recursive: true });
    copyFileSync(join(ROOT, f), join(wt, f));
  }
  return wt;
}

/** A copy of the scanner's module set from `scannerDir` with `rule` disabled in the one module that emits it. */
async function controlScanner(scannerDir, rule) {
  const { moduleSet, extractRules, disableRule } = await lib();
  const emitters = extractRules(scannerDir).filter((r) => r.rule === rule).map((r) => r.module);
  if (emitters.length !== 1) throw new ToolError(`control rule ${rule} is emitted by ${emitters.length} module(s) of the scanner, not exactly one`);
  const base = tempDir('equivalence-control-');
  const dir = join(base, 'scripts');
  for (const path of moduleSet(scannerDir)) {
    const rel = path.slice('scripts/'.length);
    mkdirSync(dirname(join(dir, rel)), { recursive: true });
    copyFileSync(join(scannerDir, rel), join(dir, rel));
  }
  const rel = emitters[0].slice('scripts/'.length);
  let changed;
  try {
    changed = disableRule(readFileSync(join(dir, rel), 'utf8'), rule, emitters[0]);
  } catch (err) {
    throw new ToolError(`control: ${err.message}`);
  }
  writeFileSync(join(dir, rel), changed);
  if (spawnSync(process.execPath, ['--check', join(dir, rel)], { stdio: 'ignore' }).status !== 0) {
    throw new ToolError(`control: ${emitters[0]} does not parse with ${rule} disabled`);
  }
  linkModules(base);
  return { dir, emitter: emitters[0] };
}

const firstDifferentLine = (a, b) => {
  const x = a.split('\n');
  const y = b.split('\n');
  for (let i = 0; i < Math.max(x.length, y.length); i += 1) if (x[i] !== y[i]) return [x[i] ?? '(end of output)', y[i] ?? '(end of output)'];
  return ['', ''];
};

async function compare(opts) {
  const small = opts.trees.length > 0 || opts.baselineScanner || opts.newScanner || opts.fixtures;
  if (!small) {
    const dirty = git(['status', '--porcelain', '--untracked-files=no']).trim();
    if (dirty) throw new ToolError('tracked files have uncommitted changes; commit them first (the plant trees are checkouts of HEAD)');
  }
  const sha = opts.baseline ? revision(opts.baseline) : null;
  const baseDir = opts.baselineScanner ? resolve(opts.baselineScanner) : extractScanner(sha);
  const newDir = opts.newScanner ? resolve(opts.newScanner) : join(ROOT, 'scripts');
  for (const d of [baseDir, newDir]) if (!existsSync(join(d, 'check-hygiene.mjs'))) throw new ToolError(`no check-hygiene.mjs in the ${d === baseDir ? 'baseline' : 'new'} scanner directory`);
  if (realpathSync(baseDir) === realpathSync(newDir)) throw new ToolError('the baseline and the new scanner are the same directory');
  const control = opts.control ? await controlScanner(newDir, opts.control) : null;
  const sideDir = control ? control.dir : newDir;
  const work = tempDir('equivalence-compare-');
  const gitGlobal = join(work, 'gitconfig');
  writeFileSync(gitGlobal, '');

  const cases = [];
  const problems = [];
  const treeCase = (tree, cwd, argvShown, argv, expected) => {
    const env = spawnEnv({}, gitGlobal);
    const b = scan(baseDir, argv, cwd, env);
    const n = scan(sideDir, argv, cwd, env);
    const exp = typeof expected === 'function' ? expected(b) : expected;
    for (const [side, r] of [['baseline', b], ['new', n]]) {
      if (![0, 1].includes(r.exit) || !COUNT_LINE.test(countLine(r.stdout))) problems.push(`${tree}: the ${side} scanner exited ${r.exit} without a count line`);
    }
    if (b.exit !== exp) problems.push(`${tree}: the baseline scanner exited ${b.exit}, expected ${exp}`);
    cases.push({ tree, mode: 'default', argv: argvShown, expected_exit: exp, b, n, counted: true });
  };

  // the clean tree and every plant (full run only)
  if (!small) {
    const { applyPlant, loadPlants, restorePlant } = await import(pathToFileURL(join(ROOT, 'scripts', 'gate-proof', 'lib.mjs')).href);
    const wt = checkout('tree');
    treeCase('clean', wt, ['--root', '<clean tree>'], ['--root', wt], 0);
    const pristine = git(['status', '--porcelain', '-z'], { cwd: wt });
    const plants = loadPlants(ROOT, 'hygiene');
    for (let i = 0; i < plants.length; i += 1) {
      const p = plants[i];
      const created = [];
      let written;
      try {
        written = await applyPlant(wt, join(wt, 'gates', 'plants'), p, created);
      } catch (err) {
        throw new ToolError(`plant ${i} does not apply: ${err.message.replaceAll(wt, '<tree>')}`);
      }
      treeCase(`plant:${i}:${p.expectFailPattern}`, wt, ['--root', '<plant tree>'], ['--root', wt], (b) => (b.stdout.includes(p.expectFailPattern) ? 1 : 0));
      restorePlant(wt, written, created);
      if (git(['status', '--porcelain', '-z'], { cwd: wt }) !== pristine) throw new ToolError(`plant ${i} did not restore cleanly`);
    }
  }
  for (const t of opts.trees) {
    const dir = resolve(t);
    treeCase(`tree:${basename(dir)}`, dir, ['--root', '<tree>'], ['--root', dir], (b) => b.exit);
  }

  // fixtures: every CLI case and every in-process case
  if (!small || opts.fixtures) {
    const fixtures = await loadFixtures(opts.fixtures);
    const expectedPath = fixtures.expectedFile ?? join(ROOT, 'scripts', 'hygiene', 'fixtures', 'equivalence-expected.json');
    if (!existsSync(expectedPath)) throw new ToolError('the fixtures have no expected file; run record first');
    const expected = JSON.parse(readFileSync(expectedPath, 'utf8'));
    const built = fixtures.buildFixtures(join(work, 'trees'));
    for (const c of built.cli) {
      const rec = expected.cli?.find((e) => e.fixture === c.fixture && e.mode === c.mode);
      if (!rec) throw new ToolError(`fixture ${c.fixture} ${c.mode} is not in the expected file`);
      const env = spawnEnv(c.env, gitGlobal);
      const cwd = join(work, 'trees', c.fixture);
      const b = scan(baseDir, c.argv, cwd, env);
      const n = scan(sideDir, c.argv, cwd, env);
      for (const [side, r] of [['baseline', b], ['new', n]]) if (![0, 1, 2].includes(r.exit)) problems.push(`fixture:${c.fixture} ${c.mode}: the ${side} scanner exited ${r.exit}`);
      if (b.exit !== rec.exit) problems.push(`fixture:${c.fixture} ${c.mode}: the baseline scanner exited ${b.exit}, the expected file says ${rec.exit}`);
      cases.push({ tree: `fixture:${c.fixture}`, mode: c.mode, argv: c.argv, expected_exit: rec.exit, b, n, counted: false, env: c.env });
    }
    const bRules = await import(pathToFileURL(join(baseDir, 'hygiene', 'rules.mjs')).href);
    const nRules = await import(pathToFileURL(join(sideDir, 'hygiene', 'rules.mjs')).href);
    for (const p of built.inProcess) {
      const b = `${JSON.stringify(bRules.scanText(p.file, p.text, p.options), null, 1)}\n`;
      const n = `${JSON.stringify(nRules.scanText(p.file, p.text, p.options), null, 1)}\n`;
      cases.push({ tree: `fixture:${p.fixture}`, mode: `in-process ${JSON.stringify(p.options)}`, argv: [], expected_exit: 0, b: { stdout: b, exit: 0 }, n: { stdout: n, exit: 0 }, counted: false });
    }
  }
  if (cases.length === 0) throw new ToolError('nothing to compare');

  const rows = cases.map((c) => ({
    tree: c.tree,
    mode: c.mode,
    argv: c.argv,
    expected_exit: c.expected_exit,
    baseline: { stdout: digest(c.b.stdout), ...(c.counted ? { count_line: countLine(c.b.stdout) } : {}), exit: c.b.exit },
    new: { stdout: digest(c.n.stdout), ...(c.counted ? { count_line: countLine(c.n.stdout) } : {}), exit: c.n.exit },
    same: c.b.stdout === c.n.stdout && c.b.exit === c.n.exit,
  }));
  const first = cases.find((c, i) => !rows[i].same) ?? null;
  const differences = rows.filter((r) => !r.same).length;
  let names;
  try { names = (await import(pathToFileURL(join(ROOT, 'scripts', 'hygiene', 'rules.mjs')).href)).forbiddenNames(userInfo().username); } catch { names = []; }
  if (opts.evidence) {
    const evidence = {
      baseline: sha,
      head: revision('HEAD'),
      scanners: {
        baseline: { dir_label: opts.baselineScanner ? 'baseline scanner directory' : 'baseline revision, git archive', blobs: await blobs(baseDir) },
        new: { dir_label: opts.newScanner ? 'new scanner directory' : 'working tree scripts/', blobs: await blobs(newDir) },
        ...(control ? { control: { dir_label: 'control copy of the new scanner', blobs: await blobs(control.dir), emitter: control.emitter } } : {}),
      },
      env: {
        PATH: 'inherited',
        HOME: 'inherited, the same for both sides',
        GIT_CONFIG_NOSYSTEM: '1',
        GIT_CONFIG_GLOBAL: 'an empty file',
        HYGIENE_FORBIDDEN_NAMES: 'empty unless a case sets a fake value (values withheld)',
        HYGIENE_PRIVATE_REPOS: 'empty unless a case sets a fake value (values withheld)',
        cases_with_hygiene_values: cases.filter((c) => c.env && HYGIENE_VARS.some((k) => c.env[k])).map((c) => ({
          tree: c.tree, mode: c.mode, ...Object.fromEntries(HYGIENE_VARS.map((k) => [k, Boolean(c.env[k])])),
        })),
        username_forbidden: names.length > 0,
      },
      cases: rows,
      scanner_refused: rows.filter((r) => r.tree.startsWith('plant:') && r.expected_exit === 1).length,
      differences,
      ...(control ? { control: { rule: opts.control, exit: problems.length ? 2 : 1, first_difference: first ? { tree: first.tree, mode: first.mode } : null } } : {}),
    };
    mkdirSync(dirname(resolve(opts.evidence)), { recursive: true });
    writeFileSync(resolve(opts.evidence), `${JSON.stringify(evidence, null, 2)}\n`);
  }
  if (problems.length > 0) {
    for (const p of problems) console.log(`equivalence: tool error: ${p}`);
    return 2;
  }
  console.log(`equivalence: ${rows.length} case(s) compared, ${differences} difference(s)`);
  if (first) {
    const [b, n] = firstDifferentLine(first.b.stdout, first.n.stdout);
    console.log(`first difference: tree ${first.tree}, mode ${first.mode}`);
    if (first.b.exit !== first.n.exit) console.log(`exit: baseline ${first.b.exit}, new ${first.n.exit}`);
    console.log(`baseline: ${b}`);
    console.log(`new: ${n}`);
  }
  if (control) {
    if (!first) {
      console.log(`control not detected: disabling ${opts.control} in ${control.emitter} changed no output`);
      return 1;
    }
    console.log(`control detected: ${opts.control} disabled in ${control.emitter}`);
    return 1;
  }
  return first ? 1 : 0;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  return opts.mode === 'record' ? record(opts) : compare(opts);
}

main().then((code) => {
  cleanup();
  process.exitCode = code;
}, (err) => {
  cleanup();
  const message = err instanceof ToolError ? err.message : `tool error: ${err.message}`;
  console.error(`equivalence: ${message.replaceAll(tmpdir(), '<tmp>').replaceAll(ROOT, '<repo>')}`);
  process.exitCode = 2;
});
