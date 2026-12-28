// Phase paths (FR-003), shared by route-implementer.mjs and review-plan.mjs so both see the same paths:
//   parsePhases / phaseTaskLines   the "## Phase N:" sections of tasks.md and their task lines
//   extractPaths / phasePaths      the repository paths those lines name, normalised, feature records dropped
//   normalisePath                  refuses a token with a ".." segment or one that normalisation changes
//   matchesPattern / matchesPatterns  the glob matcher (research R2), "!" patterns exclude
//   loadRootFiles                  the only reader of governance/root-files.json (data-model "Root files")
// Node built-ins only: the hygiene gate runs without an install.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, posix, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
export const ROOT_FILES_FILE = join(REPO_ROOT, 'tooling/speckit/governance/root-files.json');
export const REQUIRED_ROOT_FILES = ['Cargo.lock', 'Cargo.toml', 'package.json', 'pnpm-lock.yaml', 'rust-toolchain.toml'];
const FEATURE_RECORDS = ['specs/', 'ops/'];

// The same rules as story_phase_table in the story extension's common.sh. The title is what follows the whitespace
// after the colon and holds no line terminator; it starts with a non-space, so no two quantifiers overlap and the
// match cannot backtrack. An empty title leaves group 2 undefined.
const PHASE_HEADING = /^## Phase ([0-9]+):\s*(\S[^\n\r\u2028\u2029]*)?$/;
const TASK_LINE = /^\s*- \[[ xX]\] T[0-9]+/;

export function parsePhases(text) {
  const phases = [];
  let current = null;
  for (const line of text.split('\n')) {
    const heading = PHASE_HEADING.exec(line);
    if (heading) {
      current = { phase: heading[1], title: (heading[2] ?? '').trim(), tasks: [] };
      phases.push(current);
    } else if (line.startsWith('## ')) {
      current = null;
    } else if (current && TASK_LINE.test(line)) {
      current.tasks.push(line);
    }
  }
  return phases;
}

export function phaseTaskLines(text, phase) {
  return parsePhases(text).find((p) => p.phase === String(phase))?.tasks ?? null;
}

export class PhasePathError extends Error {
  constructor(token, reason) {
    super(`phase path ${JSON.stringify(token)} ${reason}`);
    this.name = 'PhasePathError';
    this.token = token;
  }
}

// Returns the token unchanged when it is already normal; throws naming it otherwise.
export function normalisePath(token) {
  if (token.split('/').includes('..')) throw new PhasePathError(token, 'has a ".." segment');
  if (posix.normalize(token) !== token) throw new PhasePathError(token, `is not normalised (${posix.normalize(token)})`);
  return token;
}

// Strips trailing sentence punctuation (",.;:)"), but never a dot that belongs to a "." or ".." segment: the last
// segment made of dots only is kept, so normalisePath sees and refuses "crates/.." or "crates/x/." as written.
function stripTrailing(word) {
  let w = word;
  while (/[,.;:)]$/.test(w)) {
    if (w.endsWith('.') && /^\.+$/.test(w.slice(w.lastIndexOf('/') + 1))) break;
    w = w.slice(0, -1);
  }
  return w;
}

// Candidate tokens of one line: every backticked span, and the word after " in " / " at " outside backticks.
function tokens(line) {
  const out = [];
  for (const m of line.matchAll(/`([^`]*)`/g)) out.push({ token: stripTrailing(m[1]), backticked: true });
  const words = line.replace(/`[^`]*`/g, ' ` ').split(/\s+/);
  for (let i = 0; i + 1 < words.length; i++) {
    if ((words[i] === 'in' || words[i] === 'at') && words[i + 1] !== '`') out.push({ token: stripTrailing(words[i + 1]), backticked: false });
  }
  return out;
}

function isPath({ token, backticked }, rootFiles, topLevelDirs) {
  if (!token || /\s/.test(token) || token.includes('://') || token.startsWith('/') || token.startsWith('~')) return false;
  if (rootFiles.includes(token)) return true;
  if (!token.includes('/')) return false;
  return backticked || topLevelDirs.includes(token.split('/')[0]);
}

// UTF-16 code-unit order, the order of the default sort, made explicit.
const byCodeUnit = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

// The repository paths named by task lines: sorted, unique, without the feature records under specs/ and ops/.
// Throws PhasePathError for a path token with a ".." segment or one that normalisation changes.
export function extractPaths(lines, { rootFiles, topLevelDirs }) {
  const paths = new Set();
  for (const line of lines) {
    for (const t of tokens(line)) {
      if (!isPath(t, rootFiles, topLevelDirs)) continue;
      const path = normalisePath(t.token);
      if (!FEATURE_RECORDS.some((r) => path.startsWith(r))) paths.add(path);
    }
  }
  return [...paths].sort(byCodeUnit);
}

// The paths of one phase, or null when tasks.md has no such phase.
export function phasePaths(text, phase, opts) {
  const lines = phaseTaskLines(text, phase);
  return lines === null ? null : extractPaths(lines, opts);
}

// The top-level directories tracked at HEAD, so the result does not depend on untracked files. gitBin: the git to
// run; the router passes its git from fixed locations.
export function topLevelDirs(root = REPO_ROOT, gitBin = 'git') {
  // The router passes a git it has already resolved from a fixed location, never a PATH lookup.
  return execFileSync(gitBin, ['ls-tree', '-d', '--name-only', 'HEAD'], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean); // NOSONAR S4036: the binary is already resolved from a fixed location
}

const escape = (s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
const segment = (s) => s.split('*').map(escape).join('[^/]*');

function globToRegExp(pattern) {
  const parts = pattern.split('/');
  let re = '';
  parts.forEach((part, i) => {
    const last = i === parts.length - 1;
    if (part === '**') re += last ? '.*' : '(?:[^/]*/)*';
    else re += segment(part) + (last ? '' : '/');
  });
  return new RegExp(`^${re}$`);
}

// A named directory ("a/b/" or "a/b/**") stands for its contents: it matches when the pattern matches a child.
const CHILD = '\u0000';
function subject(path) {
  if (path.endsWith('/**')) return `${path.slice(0, -2)}${CHILD}`;
  if (path.endsWith('/')) return `${path}${CHILD}`;
  return path;
}

// One positive glob: "**" spans any number of segments, "*" any characters within one, the rest is literal.
export function matchesPattern(pattern, path) {
  return globToRegExp(pattern).test(subject(path));
}

// A path matches a list when it matches at least one positive pattern and no "!" exclusion.
export function matchesPatterns(patterns, path) {
  const positive = patterns.filter((p) => !p.startsWith('!'));
  const excluded = patterns.filter((p) => p.startsWith('!')).map((p) => p.slice(1));
  return positive.some((p) => matchesPattern(p, path)) && !excluded.some((p) => matchesPattern(p, path));
}

// A file as it may appear in a message: repository-relative inside the repository, its name alone outside it, so no
// home or temporary path reaches a log (review R1-03).
function shownPath(file) {
  const rel = relative(REPO_ROOT, resolve(file));
  return rel && !rel.startsWith('..') && !isAbsolute(rel) ? rel.split('\\').join('/') : basename(file);
}

// The root files of governance/root-files.json; throws naming the problem when the file is not valid.
export function loadRootFiles(file = ROOT_FILES_FILE) {
  let data;
  try {
    data = JSON.parse(readFileSync(file, 'utf8'));
  } catch (e) {
    throw new Error(`root-files.json: cannot read ${shownPath(file)}: ${e.code ?? e.message}`, { cause: e });
  }
  const names = data !== null && typeof data === 'object' && !Array.isArray(data) ? data.root_files : undefined;
  if (!Array.isArray(names)) throw new Error('root-files.json: root_files must be an array of file names');
  for (const n of names) {
    if (typeof n !== 'string' || n === '' || n.includes('/')) {
      throw new Error(`root-files.json: root_files entry ${JSON.stringify(n)} is not a plain file name`);
    }
  }
  const missing = REQUIRED_ROOT_FILES.filter((n) => !names.includes(n));
  if (missing.length > 0) throw new Error(`root-files.json: root_files lacks ${missing.join(', ')}`);
  return names;
}
