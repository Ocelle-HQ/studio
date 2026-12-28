#!/usr/bin/env node
// The landing record of a mission or op (contracts/landing-record.md, data-model "Landing record" and "Landing start",
// research R8, FR-032). Works on the repository of its working directory; writes files and never commits.
//
//   landing-record.mjs start  <feature-dir>                writes <feature-dir>/reviews/landing/start.sha = HEAD (once)
//   landing-record.mjs write  <feature-dir> --pr <number>  writes <feature-dir>/reviews/landing.json
//   landing-record.mjs squash <feature-dir> <sha> <head>   records the squash-merge SHA and the PR's merged head
//
// write: with phase bases B1..Bk (reviews/phase-N/base.sha) and S = start.sha, phase i holds the first-parent
// non-merge commits of (Bi, B(i+1)] for i < k and (Bk, S] for phase k; (S, HEAD] is the landing bucket. Merge commits
// and commits reached only through a merge are in no bucket. followed_up is copied from the feature's triage record
// (triage.ref, or op.md's `triage:`), whose `followed_up` frontmatter is a list of <feature-dir>/phase-<N>.
// squash: <sha> must be a single-parent commit that is an ancestor of origin/main (as fetched; this never fetches);
// <head> must be a commit for which `git merge-tree --write-tree <sha>^ <head>` succeeds and writes <sha>'s tree.
// Every git it runs is the first of route-implementer.mjs's GIT_LOCATIONS that exists, never one found on PATH; a
// missing git is a refusal.
// Prints the record. Exit 0 ok, 1 missing or inconsistent records, a refused SHA or no git, 2 usage.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GIT_LOCATIONS } from './route-implementer.mjs';

const FEATURE_RE = /^(specs|ops)\/[0-9]{3,}-[a-z0-9-]+$/;
const SHA_RE = /^[0-9a-f]{40}$/;
const FOLLOWED_RE = /^[0-9]{3,}-[a-z0-9]+(-[a-z0-9]+)*\/phase-[0-9]+$/;
const USAGE = 'usage: landing-record.mjs start <feature-dir> | write <feature-dir> --pr <number> | squash <feature-dir> <sha> <head>';

class Refusal extends Error {
  constructor(message, code = 1) {
    super(message);
    this.code = code;
  }
}
const usage = (msg = USAGE) => new Refusal(msg, 2);

// The git of this run: cli() sets it, from the fixed locations unless a test passes one (null: none found).
let gitBin = null;
function requireGit() {
  if (!gitBin) throw new Refusal(`git not found in ${GIT_LOCATIONS.map((p) => dirname(p)).join(', ')}`);
  return gitBin;
}
function git(...args) {
  const r = spawnSync(requireGit(), args, { encoding: 'utf8' });
  return { ok: r.status === 0, status: r.status, out: (r.stdout ?? '').trim() };
}
const gitOut = (...args) => execFileSync(requireGit(), args, { encoding: 'utf8' }).trim();

// UTF-16 code-unit order, the order of the default sort, made explicit.
const byCodeUnit = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

function sorted(v) {
  if (Array.isArray(v)) return v.map(sorted);
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort(byCodeUnit).map((k) => [k, sorted(v[k])]));
  return v;
}
const toJson = (v) => `${JSON.stringify(sorted(v), null, 2)}\n`;

function readSha(file, what) {
  if (!existsSync(file)) throw new Refusal(`${what} is missing`);
  const s = readFileSync(file, 'utf8').trim();
  if (!SHA_RE.test(s)) throw new Refusal(`${what} does not hold a full commit SHA`);
  if (!git('cat-file', '-e', `${s}^{commit}`).ok) throw new Refusal(`${what} names ${s}, which is not a commit`);
  return s;
}

function featureDir(arg) {
  if (typeof arg !== 'string' || !FEATURE_RE.test(arg)) throw usage(`feature-dir must match ${FEATURE_RE.source}`);
  if (!existsSync(arg) || !statSync(arg).isDirectory()) throw new Refusal(`${arg} does not exist`);
  return arg;
}

function start(fd) {
  const head = gitOut('rev-parse', 'HEAD');
  const file = join(fd, 'reviews', 'landing', 'start.sha');
  if (existsSync(file)) {
    const have = readFileSync(file, 'utf8').trim();
    if (have !== head) throw new Refusal(`${file} already names ${have}; start runs once`);
  } else {
    mkdirSync(join(fd, 'reviews', 'landing'), { recursive: true });
    writeFileSync(file, `${head}\n`);
  }
  return { start: head };
}

// Frontmatter value of a key in the first block, or undefined.
function frontmatter(text, key) {
  const lines = text.split('\n');
  if (lines[0] !== '---') return undefined;
  for (let i = 1; i < lines.length && lines[i] !== '---'; i++) {
    if (lines[i].startsWith(`${key}:`)) return lines[i].slice(key.length + 1).trim();
  }
  return undefined;
}

function followedUp(fd) {
  let ref;
  if (existsSync(join(fd, 'triage.ref'))) ref = readFileSync(join(fd, 'triage.ref'), 'utf8').trim();
  else if (existsSync(join(fd, 'op.md'))) ref = frontmatter(readFileSync(join(fd, 'op.md'), 'utf8'), 'triage')?.replace(/^"|"$/g, '');
  if (!ref) return [];
  if (!/^triage\/[0-9]+-[a-z0-9-]+\.md$/.test(ref) || !existsSync(ref)) throw new Refusal(`triage record '${ref}' of ${fd} is missing`);
  // Read the value the way triage status.sh does (triage_field): one leading and one trailing double quote are
  // stripped, and an empty value is no list, so a record that passes triage is never refused here.
  const raw = frontmatter(readFileSync(ref, 'utf8'), 'followed_up');
  const value = raw?.replace(/^"/, '').replace(/"$/, '').trim();
  if (value === undefined || value === '') return [];
  const m = /^\[(.*)\]$/.exec(value);
  const items = m ? (m[1].trim() === '' ? [] : m[1].split(',').map((s) => s.trim())) : null;
  if (!items || items.some((s) => !FOLLOWED_RE.test(s))) throw new Refusal(`${ref}: followed_up '${value}' is not a list of <feature-dir>/phase-<N>`);
  return items;
}

function write(fd, pr) {
  const phases = existsSync(join(fd, 'reviews'))
    ? readdirSync(join(fd, 'reviews'))
        .map((n) => /^phase-([0-9]+)$/.exec(n))
        .filter((m) => m && statSync(join(fd, 'reviews', m[0])).isDirectory())
        .map((m) => Number(m[1]))
        .sort((a, b) => a - b)
    : [];
  if (phases.length === 0) throw new Refusal(`${fd} has no reviews/phase-N`);
  const bases = phases.map((n) => readSha(join(fd, 'reviews', `phase-${n}`, 'base.sha'), `phase-${n}/base.sha`));
  const s = readSha(join(fd, 'reviews', 'landing', 'start.sha'), 'reviews/landing/start.sha');
  if (!git('merge-base', '--is-ancestor', s, 'HEAD').ok) throw new Refusal(`start.sha ${s} is not an ancestor of HEAD`);
  // The first-parent line of HEAD, oldest first, and the position of every boundary on it.
  const line = gitOut('rev-list', '--first-parent', '--reverse', 'HEAD').split('\n');
  const at = new Map(line.map((c, i) => [c, i]));
  const bounds = [...bases, s];
  bounds.forEach((b, i) => {
    if (!at.has(b)) throw new Refusal(`${i < bases.length ? `phase-${phases[i]}/base.sha` : 'start.sha'} ${b} is not on the first-parent line of HEAD`);
    if (i > 0 && at.get(b) < at.get(bounds[i - 1])) throw new Refusal('base commits and start.sha are not in first-parent order');
  });
  const merges = new Set(gitOut('rev-list', '--first-parent', '--merges', 'HEAD').split('\n').filter(Boolean));
  const range = (from, to) => line.slice(at.get(from) + 1, to === undefined ? line.length : at.get(to) + 1).filter((c) => !merges.has(c));
  const bucket = (commits) => ({ commits, count: commits.length });
  const record = {
    feature: fd,
    followed_up: followedUp(fd),
    head: null,
    landing: bucket(range(s)),
    phases: Object.fromEntries(phases.map((n, i) => [String(n), bucket(range(bounds[i], bounds[i + 1]))])),
    pr,
    squash: null,
  };
  const file = join(fd, 'reviews', 'landing.json');
  if (existsSync(file)) {
    const old = parseRecord(file);
    record.squash = old.squash ?? null;
    record.head = old.head ?? null;
  }
  writeFileSync(file, toJson(record));
  return record;
}

function parseRecord(file) {
  try {
    const rec = JSON.parse(readFileSync(file, 'utf8'));
    if (rec && typeof rec === 'object' && !Array.isArray(rec)) return rec;
  } catch {
    // reported below
  }
  throw new Refusal(`${file} is not a JSON object`);
}

function squash(fd, sha, head) {
  const file = join(fd, 'reviews', 'landing.json');
  if (!existsSync(file)) throw new Refusal(`${file} is missing; run write first`);
  const rec = parseRecord(file);
  if (!SHA_RE.test(sha)) throw new Refusal(`squash SHA '${sha}' is not 40 lower-case hex digits`);
  if (!git('cat-file', '-e', `${sha}^{commit}`).ok) throw new Refusal(`${sha} is not a commit`);
  if (!git('rev-parse', '-q', '--verify', 'refs/remotes/origin/main^{commit}').ok) throw new Refusal('origin/main is not fetched');
  if (!git('merge-base', '--is-ancestor', sha, 'refs/remotes/origin/main').ok) throw new Refusal(`${sha} is not on origin/main`);
  const parents = gitOut('rev-list', '--parents', '-n', '1', sha).split(' ').length - 1;
  if (parents !== 1) throw new Refusal(`${sha} has ${parents} parents; a squash commit has one`);
  if (!SHA_RE.test(head)) throw new Refusal(`head '${head}' is not 40 lower-case hex digits`);
  if (!git('cat-file', '-e', `${head}^{commit}`).ok) throw new Refusal(`${head} is not a commit`);
  const merged = git('merge-tree', '--write-tree', `${sha}^`, head);
  if (!merged.ok) throw new Refusal(`git merge-tree --write-tree ${sha}^ ${head} reports a conflict or failed`);
  const tree = merged.out.split('\n')[0];
  if (tree !== gitOut('rev-parse', `${sha}^{tree}`)) throw new Refusal(`${head} merged onto ${sha}^ does not give the squash commit's tree`);
  for (const [k, v] of [['squash', sha], ['head', head]]) {
    if (rec[k] !== null && rec[k] !== undefined && rec[k] !== v) throw new Refusal(`${k} is already ${rec[k]}`);
  }
  rec.squash = sha;
  rec.head = head;
  writeFileSync(file, toJson(rec));
  return rec;
}

function main(argv) {
  const [mode, ...rest] = argv;
  if (mode === 'start') {
    if (rest.length !== 1) throw usage();
    return start(featureDir(rest[0]));
  }
  if (mode === 'write') {
    if (rest.length !== 3 || rest[1] !== '--pr' || !/^[1-9][0-9]{0,8}$/.test(rest[2])) throw usage();
    return write(featureDir(rest[0]), Number(rest[2]));
  }
  if (mode === 'squash') {
    if (rest.length !== 3) throw usage();
    return squash(featureDir(rest[0]), rest[1], rest[2]);
  }
  throw usage();
}

/**
 * Runs one command line. Exported for the tests, which pass the git to run.
 * @param {string[]} argv
 * @param {{ gitBin?: string | null }} [opts]  gitBin: the git to run (null = none found)
 */
export function cli(argv, { gitBin: bin = GIT_LOCATIONS.find((loc) => existsSync(loc)) ?? null } = {}) {
  gitBin = bin;
  try {
    if (!git('rev-parse', '--show-toplevel').ok) throw new Refusal('not inside a git repository', 2);
    process.chdir(gitOut('rev-parse', '--show-toplevel'));
    process.stdout.write(toJson(main(argv)));
  } catch (e) {
    if (!(e instanceof Refusal)) throw e;
    process.stderr.write(`landing-record: ${e.message}\n`);
    process.exit(e.code);
  }
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) cli(process.argv.slice(2));
