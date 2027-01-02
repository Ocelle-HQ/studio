// The no-parse check (research R13, FR-019): nothing in Studio parses the raw Spec Kit trees under
// contracts/spec-kit/fixtures/raw/. It never opens a file under that path.
//   1. References: every tracked file outside the raw trees is searched, as text, for the raw-tree path fragment; a
//      file outside the closed allow-list that names it is a finding.
//   2. Entries: the top-level entries of each raw tree, and the entries directly under its .specify/, come from the
//      path listing alone and must be in the allow-list of research R11.
//   node scripts/spec-kit-contract/no-parse.mjs [<root>]
// Exit 0 with `no-parse: 0 findings (...)`, 1 on a finding, 2 when there is no raw tree (fail closed).
// It cannot see a reader that builds the path at run time; the phase review covers that (R13).
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { byCodeUnit } from './generate.mjs';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** The raw trees' directory, with its trailing slash. */
export const RAW_DIR = 'contracts/spec-kit/fixtures/raw/';
/** The path fragment a reference names. */
export const RAW_FRAGMENT = 'spec-kit/fixtures/raw';
/** The closed list of files that may name the raw-tree path (R13); a trailing `/` names a directory. */
export const REFERENCE_ALLOW_LIST = Object.freeze([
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
/** The entries a raw tree may hold at its top level (R11): the two directories `specify init` writes and `specs`. */
export const RAW_TOP_LEVEL = Object.freeze(['.agent-commands', '.specify', 'specs']);
/** The entries a raw tree may hold directly under its .specify/ (R11): what the 1.4.8 tree and the stock commands write. */
export const RAW_SPECIFY_ENTRIES = Object.freeze([
  '.gitignore',
  'init-options.json',
  'integration.json',
  'integrations',
  'memory',
  'scripts',
  'templates',
  'workflows',
]);

const allowed = (path) => REFERENCE_ALLOW_LIST.some((entry) => (entry.endsWith('/') ? path.startsWith(entry) : path === entry));
const gitEnv = () => Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));

/**
 * The git both checks run: the first of these fixed system locations that exists, never a PATH entry the caller
 * controls (SonarCloud S4036; the fixed-path precedent of tooling/speckit/bin/route-implementer.mjs).
 */
export const GIT_LOCATIONS = Object.freeze(['/usr/bin/git', '/usr/local/bin/git', '/opt/homebrew/bin/git', '/bin/git']);
const GIT = GIT_LOCATIONS.find((p) => existsSync(p)) ?? null;

/** The tracked files of `root`, repository-relative, listed by `gitBin` (tests: null = no git); no git fails closed. */
export function trackedFiles(root = ROOT, gitBin = GIT) {
  if (!gitBin) throw new Error(`git not found in ${GIT_LOCATIONS.map((p) => dirname(p)).join(', ')}`);
  const r = spawnSync(gitBin, ['-C', root, 'ls-files', '-z'], { encoding: 'utf8', env: gitEnv(), maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(`git ls-files failed in ${root}: ${r.stderr.trim()}`);
  return r.stdout.split('\0').filter(Boolean);
}

/** The entry findings of the raw trees, from their tracked paths alone: `{ trees, findings }`. */
function entryFindings(rawPaths) {
  const trees = new Map();
  for (const path of rawPaths) {
    const [tree, top, child] = path.slice(RAW_DIR.length).split('/');
    if (!trees.has(tree)) trees.set(tree, new Set());
    const entries = trees.get(tree);
    if (!RAW_TOP_LEVEL.includes(top)) entries.add(top);
    else if (top === '.specify' && child !== undefined && !RAW_SPECIFY_ENTRIES.includes(child)) entries.add(`.specify/${child}`);
  }
  const findings = [];
  for (const [tree, entries] of [...trees].sort(([a], [b]) => byCodeUnit(a, b))) {
    for (const entry of [...entries].sort(byCodeUnit)) findings.push({ kind: 'entry', tree: `${RAW_DIR}${tree}`, entry });
  }
  return { trees: trees.size, findings };
}

/**
 * Run the check: `{ code, findings, lines }`. `listFiles(root)` lists the tracked files and `readFile(path)` reads one
 * file by absolute path; both are injectable, so a test can prove that no raw-tree file is opened.
 */
export function runNoParse({ root = ROOT, listFiles = trackedFiles, readFile = (path) => readFileSync(path, 'utf8') } = {}) {
  const files = listFiles(root);
  const raw = files.filter((p) => p.startsWith(RAW_DIR));
  const { trees, findings } = entryFindings(raw);
  if (trees === 0) return { code: 2, findings: [], lines: [`no-parse: fail closed: no raw tree is tracked under ${RAW_DIR}`] };
  let searched = 0;
  for (const path of files) {
    if (path.startsWith(RAW_DIR) || allowed(path)) continue;
    searched += 1;
    if (readFile(join(root, path)).includes(RAW_FRAGMENT)) findings.push({ kind: 'reference', path });
  }
  const lines = findings.map((f) =>
    f.kind === 'reference' ? `no-parse: ${f.path}: names ${RAW_FRAGMENT} outside the allow-list` : `no-parse: ${f.tree}: the entry ${f.entry} is not allowed`,
  );
  if (findings.length) return { code: 1, findings, lines: [...lines, `no-parse: ${findings.length} finding(s)`] };
  return { code: 0, findings, lines: [`no-parse: 0 findings (${searched} files searched, ${trees} raw trees)`] };
}

/** The CLI: prints the lines and returns the exit code. */
export function main(argv = process.argv.slice(2), out = process.stdout) {
  const root = argv[0] ? resolve(argv[0]) : ROOT;
  try {
    const { code, lines } = runNoParse({ root });
    for (const line of lines) out.write(`${line}\n`);
    return code;
  } catch (err) {
    out.write(`no-parse: fail closed: ${err.message}\n`);
    return 2;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = main();
