#!/usr/bin/env node
// The one place the implementer profile for a phase is chosen (FR-001). /ocelle-run, /ocelle-land and the
// studio-story workflow delegate "implement phase N" and "fix phase N" to the profile this prints, never to one they
// pick themselves. Contract: specs/001-stack-specialist-implementers/contracts/route-cli.md.
//
//   node tooling/speckit/bin/route-implementer.mjs <N> [--record]
//   -> {"paths":[...],"phase":"N","profile":"<p>","profile_section":"sha256:<hex>"|null,"rule":"stack:<p>"|"mixed"|"unmatched"}
//
// Steps, each failing closed (exit 1, nothing on stdout, the problem on stderr):
//   1. governance/routing.json is valid (contracts/routing-config.md rules 1-7), and so is governance/root-files.json;
//      a profile outside the implementer set is refused wherever it is named, whether or not a phase would use it.
//   2. The current feature (.specify/feature.json, specs/NNN-x or ops/NNN-x) has phase N in its tasks.md.
//   3. The phase paths (FR-003, lib/phase-paths.mjs): a token with a ".." segment or one normalisation changes is refused.
//   4. Each path is matched against the configured specialists; a path two specialists match is refused.
//   5. The rule (FR-004): stack:<p> when every path matches the one specialist p; unmatched when none matches one
//      (or there is no path); mixed otherwise. unmatched and mixed choose the default.
//   6. The chosen profile has .claude/agents/<p>.md.
//   7. reviews/phase-N/route.json must resolve inside the feature directory (no symlinked reviews, phase directory or
//      record pointing elsewhere); an existing one must be readable, name an implementer and name the chosen profile.
//   8. profile_section: the hash of the profile's stack (or general notes) section at HEAD (lib/profile-section.mjs).
//   9. --record: refused while the agent file differs from HEAD; writes route.json (exactly the printed line) when it
//      does not exist yet. An existing record is never rewritten. Without --record nothing is written.
// Every git the router runs (the HEAD tree listing and git show) is the one resolved from the fixed locations below,
// never one found on PATH; a missing git is its own refusal. route.sh, which commits the record, uses the caller's git.
// Exit codes: 0 routed, 1 refused, 2 usage.
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PhasePathError, loadRootFiles, matchesPatterns, phasePaths, topLevelDirs } from './lib/phase-paths.mjs';
import { sectionHash } from './lib/profile-section.mjs';

export const IMPLEMENTERS = ['implementer-ivan', 'rust-randy', 'lit-lilly', 'svelte-sven'];
export const DEFAULT_PROFILE = 'implementer-ivan';
const ROUTING_REL = 'tooling/speckit/governance/routing.json';
const ROOT_FILES_REL = 'tooling/speckit/governance/root-files.json';
const FEATURE_RE = /^(specs|ops)\/[0-9]{3,}-[a-z0-9]+(-[a-z0-9]+)*$/;
const KEYS = ['default', 'implementers', 'specialists'];

export class Refusal extends Error {}

const refuse = (msg) => {
  throw new Refusal(msg);
};
const shown = (v) => JSON.stringify(v);
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const notImplementer = (what, v) => `${what} ${typeof v === 'string' ? v : shown(v)} is not an implementer profile (${IMPLEMENTERS.join(', ')})`;

// The problems of a parsed routing configuration (contracts/routing-config.md rules 2-7), empty when it is valid.
export function routingProblems(data) {
  if (!isObject(data)) return ['routing.json: not a JSON object'];
  const problems = [];
  for (const k of Object.keys(data)) if (!KEYS.includes(k)) problems.push(`routing.json: unknown top-level key ${shown(k)}`);
  const impl = data.implementers;
  if (!Array.isArray(impl)) problems.push('routing.json: implementers must be an array');
  else {
    const seen = new Set();
    for (const p of impl) {
      if (!IMPLEMENTERS.includes(p)) problems.push(`routing.json: ${notImplementer('implementers entry', p)}`);
      else if (seen.has(p)) problems.push(`routing.json: implementers names ${p} twice`);
      seen.add(p);
    }
  }
  const def = data.default;
  if (def === undefined) problems.push('routing.json: has no default');
  else if (!IMPLEMENTERS.includes(def)) problems.push(`routing.json: ${notImplementer('default', def)}`);
  else if (def !== DEFAULT_PROFILE) problems.push(`routing.json: default must be ${DEFAULT_PROFILE}, got ${def}`);
  if (def !== undefined && Array.isArray(impl) && !impl.includes(def)) problems.push(`routing.json: default ${typeof def === 'string' ? def : shown(def)} is not in implementers`);
  const specs = data.specialists;
  if (!Array.isArray(specs)) problems.push('routing.json: specialists must be an array');
  else {
    const seen = new Set();
    specs.forEach((s, i) => {
      if (!isObject(s)) return problems.push(`routing.json: specialists[${i}] is not an object`);
      const p = s.profile;
      const name = typeof p === 'string' ? p : shown(p);
      if (!IMPLEMENTERS.includes(p)) problems.push(`routing.json: ${notImplementer('specialist', p)}`);
      else if (Array.isArray(impl) && !impl.includes(p)) problems.push(`routing.json: specialist ${name} is not in implementers`);
      if (p === def) problems.push(`routing.json: specialist ${name} is the default`);
      if (seen.has(p)) problems.push(`routing.json: specialist ${name} appears twice`);
      seen.add(p);
      if (!Array.isArray(s.patterns) || s.patterns.length === 0) return problems.push(`routing.json: specialist ${name} patterns must be a non-empty array`);
      for (const pat of s.patterns) {
        if (typeof pat !== 'string' || pat === '') problems.push(`routing.json: specialist ${name} has an empty or non-string pattern ${shown(pat)}`);
        else if (pat.split('/').includes('..')) problems.push(`routing.json: specialist ${name} pattern ${shown(pat)} has a ".." segment`);
        else if (pat.startsWith('/')) problems.push(`routing.json: specialist ${name} pattern ${shown(pat)} has a leading "/"`);
      }
      return undefined;
    });
  }
  return problems;
}

function loadRouting(root) {
  let text;
  try {
    text = readFileSync(join(root, ROUTING_REL), 'utf8');
  } catch (e) {
    refuse(`routing.json: cannot read ${ROUTING_REL}: ${e.code ?? e.message}`);
  }
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    refuse(`routing.json: ${ROUTING_REL} is not valid JSON`);
  }
  const problems = routingProblems(data);
  if (problems.length > 0) refuse(problems.join('; '));
  return data;
}

// The router's git: the first of these fixed system locations that exists, never a PATH entry the caller controls.
export const GIT_LOCATIONS = ['/usr/bin/git', '/usr/local/bin/git', '/opt/homebrew/bin/git', '/bin/git'];
const GIT = GIT_LOCATIONS.find((p) => existsSync(p)) ?? null;
const requireGit = (gitBin) => gitBin || refuse(`git not found in ${GIT_LOCATIONS.map((p) => dirname(p)).join(', ')}`);
function git(gitBin, root, args) {
  return execFileSync(requireGit(gitBin), args, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
}

// s without its trailing slashes, by an index scan (linear; a /\/+$/ regex backtracks on many slashes).
function withoutTrailingSlashes(s) {
  let end = s.length;
  while (end > 0 && s[end - 1] === '/') end--;
  return s.slice(0, end);
}

// The current feature directory, repository-relative.
function currentFeature(root) {
  let fd;
  try {
    fd = String(JSON.parse(readFileSync(join(root, '.specify', 'feature.json'), 'utf8')).feature_directory ?? '');
  } catch {
    refuse('no current feature: .specify/feature.json is missing or not JSON');
  }
  fd = withoutTrailingSlashes(fd);
  if (fd.startsWith(root + sep)) fd = fd.slice(root.length + 1);
  const abs = join(root, fd);
  let real = null;
  try {
    real = statSync(abs).isDirectory() ? realpathSync(abs) : null;
  } catch {
    real = null;
  }
  if (!FEATURE_RE.test(fd) || real !== join(realpathSync(root), fd)) {
    refuse(`no current feature: feature directory ${shown(fd)} is not specs/NNN-x or ops/NNN-x inside the repository`);
  }
  return fd;
}

// The agent file at HEAD, or null when HEAD does not hold it. A missing git is not "not at HEAD": it is refused.
function agentAtHead(gitBin, root, rel) {
  try {
    return git(gitBin, root, ['show', `HEAD:${rel}`]);
  } catch (e) {
    if (e instanceof Refusal) throw e;
    return null;
  }
}

// Refuses unless the record's real path is inside the feature directory: the deepest existing part of the record
// path (route.json itself, its phase directory or reviews/) is resolved, so a symlink anywhere below the feature
// directory, dangling or not, cannot send the record elsewhere.
function confineRecord(root, fd, recordRel) {
  const featureReal = realpathSync(join(root, fd));
  let probe = join(root, recordRel);
  for (;;) {
    try {
      lstatSync(probe);
      break;
    } catch {
      probe = dirname(probe);
    }
  }
  let real = null;
  try {
    real = realpathSync(probe);
  } catch {
    real = null;
  }
  if (real === null || (real !== featureReal && !real.startsWith(featureReal + sep))) {
    refuse(`${recordRel} resolves outside ${fd}; a symlinked record path is refused`);
  }
}

/**
 * Routes phase N of the current feature. Returns { line, result, recordFile, written } or throws Refusal.
 * @param {string} phase  a positive integer as a string
 * @param {{ record?: boolean, root?: string, gitBin?: string | null }} [opts]  gitBin: the git to run (tests; null = missing)
 */
export function route(phase, { record = false, root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..'), gitBin = GIT } = {}) {
  const config = loadRouting(root);
  let rootFiles;
  try {
    rootFiles = loadRootFiles(join(root, ROOT_FILES_REL));
  } catch (e) {
    refuse(e.message);
  }
  const fd = currentFeature(root);
  let tasks;
  try {
    tasks = readFileSync(join(root, fd, 'tasks.md'), 'utf8');
  } catch {
    refuse(`${fd}/tasks.md cannot be read`);
  }
  let paths;
  try {
    paths = phasePaths(tasks, phase, { rootFiles, topLevelDirs: topLevelDirs(root, requireGit(gitBin)) });
  } catch (e) {
    if (e instanceof PhasePathError) refuse(`phase ${phase}: ${e.message}`);
    throw e;
  }
  if (paths === null) refuse(`phase ${phase} is not in ${fd}/tasks.md`);

  const owners = paths.map((path) => {
    const own = config.specialists.filter((s) => matchesPatterns(s.patterns, path)).map((s) => s.profile);
    if (own.length > 1) refuse(`phase path ${path} matches the patterns of more than one specialist: ${own.join(', ')}`);
    return own[0] ?? null;
  });
  const owned = new Set(owners.filter((o) => o !== null));
  let rule;
  let profile = config.default;
  if (owned.size === 0) rule = 'unmatched';
  else if (owned.size === 1 && owners.every((o) => o !== null)) {
    profile = [...owned][0];
    rule = `stack:${profile}`;
  } else rule = 'mixed';

  const agentRel = `.claude/agents/${profile}.md`;
  if (!existsSync(join(root, agentRel))) refuse(`profile ${profile} has no ${agentRel}`);

  const recordRel = `${fd}/reviews/phase-${phase}/route.json`;
  const recordFile = join(root, recordRel);
  confineRecord(root, fd, recordRel);
  const exists = existsSync(recordFile);
  if (exists) {
    let recorded;
    try {
      recorded = JSON.parse(readFileSync(recordFile, 'utf8'));
    } catch {
      refuse(`${recordRel} cannot be read as JSON`);
    }
    const rp = isObject(recorded) ? recorded.profile : undefined;
    if (typeof rp !== 'string') refuse(`${recordRel} has no profile`);
    if (!IMPLEMENTERS.includes(rp)) refuse(`${recordRel} names ${rp}, which is not an implementer profile`);
    if (rp !== profile) refuse(`${recordRel} records profile ${rp}, but phase ${phase} now routes to ${profile}`);
  }

  const head = agentAtHead(gitBin, root, agentRel);
  if (record && (head === null || !head.equals(readFileSync(join(root, agentRel))))) {
    refuse(`--record: ${agentRel} differs from HEAD; commit it before routing is recorded`);
  }
  const result = { paths, phase: String(phase), profile, profile_section: head === null ? null : sectionHash(head.toString('utf8')), rule };
  const line = `${JSON.stringify(result)}\n`;
  let written = false;
  if (record && !exists) {
    mkdirSync(dirname(recordFile), { recursive: true });
    writeFileSync(recordFile, line, { flag: 'wx' });
    written = true;
  }
  return { line, result, recordFile: recordRel, written };
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const [phase, ...rest] = args;
  const record = rest.length === 1 && rest[0] === '--record';
  if (!/^[1-9][0-9]*$/.test(phase ?? '') || (rest.length > 0 && !record)) {
    console.error('usage: node tooling/speckit/bin/route-implementer.mjs <N> [--record]');
    process.exit(2);
  }
  try {
    process.stdout.write(route(phase, { record }).line);
  } catch (e) {
    console.error(`route-implementer: ${e instanceof Refusal ? e.message : `cannot route: ${e.message}`}`);
    process.exit(1);
  }
}
