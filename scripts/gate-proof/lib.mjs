// Gate-proof harness logic (FR-015, research R8). Top level imports Node built-ins ONLY: the hygiene and rust proof legs
// run with no workspace install. `ajv` and `yaml` are imported lazily, in the modes that run after the frozen install.
import { spawn, spawnSync } from 'node:child_process';
import {
  copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmdirSync, rmSync, writeFileSync,
} from 'node:fs';
import { tmpdir, userInfo } from 'node:os';
import { dirname, join, resolve } from 'node:path';

/**
 * Jobs in ci.yml that are not gates (research R8, contracts/ci-gates.md): `proof`, `all` and the proof-leg matrix jobs.
 * A proof-leg job id is `proof-leg`, or `proof-leg-<name>` when the matrix is split (for example by runner image); the
 * union of their `matrix.gate` lists is the proven gate set.
 */
export const NON_GATE_JOBS = Object.freeze(['proof', 'all']);
export const PROOF_LEG_JOB = /^proof-leg(?:-[a-z0-9]+)?$/;
export const isNonGateJob = (id) => NON_GATE_JOBS.includes(id) || PROOF_LEG_JOB.test(id);

export const EXCERPT_MAX = 2000;
const OFFLINE_INSTALL = 'pnpm install --offline --frozen-lockfile';
const SCHEMA_PATH = 'kitty-specs/storybook-scaffold-01M3SYDA/contracts/gate-proof-record.schema.json';

// ---------------------------------------------------------------------------------------------------------------
// Sanitiser
// ---------------------------------------------------------------------------------------------------------------

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Assembled from parts so this file itself never carries a token-shaped literal.
const AUTH_KEY = '_auth' + 'Token';
const AUTH_VALUE = new RegExp(`(${AUTH_KEY}["']?\\s*[=:]\\s*)(?!<redacted>)("[^"\\n]*"|'[^'\\n]*'|[^\\s"',}]*)`, 'g');
const TOKEN_SHAPES = [/gh[pousr]_[A-Za-z0-9]{36,}/g, /github_pat_[A-Za-z0-9_]{22,}/g, /npm_[A-Za-z0-9]{36,}/g];
// eslint-disable-next-line no-control-regex
const ANSI = /\u001b\[[0-9;?]*[ -/]*[@-~]/g;

/**
 * Replace environment-specific roots with placeholders and redact credentials.
 * Order (research R8): cwd, $HOME, /__w, /github/workspace, /github/home, repository root; then any `_authToken`
 * value; then a last-resort sweep so a record can never carry an absolute user path, a drive path or a token body.
 * @param {string} text
 * @param {{cwd?: string, home?: string, repoRoot?: string|string[], user?: string}} [ctx]
 */
export function sanitise(text, ctx = {}) {
  const cwd = ctx.cwd ?? process.cwd();
  const home = ctx.home ?? process.env.HOME ?? '';
  const repoRoots = [ctx.repoRoot ?? []].flat().filter(Boolean);
  const user = ctx.user ?? safeUser();
  const literal = (s, to) => (t) => (s && s.length > 1 && s !== '/' ? t.split(s).join(to) : t);
  let out = String(text).replace(ANSI, '');
  out = literal(cwd, '<repo>')(out);
  out = literal(home, '<home>')(out);
  out = out.replace(/\/__w\/[^/\s]+\/[^/\s]+/g, '<repo>').replace(/\/__w(?=[/\s]|$)/g, '<repo>');
  out = literal('/github/workspace', '<repo>')(out);
  out = literal('/github/home', '<home>')(out);
  for (const root of repoRoots) out = literal(root, '<repo>')(out);
  out = out.replace(AUTH_VALUE, '$1<redacted>');
  for (const re of TOKEN_SHAPES) out = out.replace(re, '<redacted>');
  out = out.replace(/\/(?:home|Users)\/[^/\s"']+/g, '<home>');
  out = out.replace(/\b[A-Za-z]:\\/g, '<drive>/');
  if (user && user.length >= 3 && user !== 'root') out = out.replace(new RegExp(`\\b${escapeRe(user)}\\b`, 'g'), '<user>');
  return out;
}

function safeUser() {
  try {
    return userInfo().username;
  } catch {
    return '';
  }
}

/** Sanitised window of output around the plant token, at most EXCERPT_MAX characters. */
export function excerptAround(output, token, ctx) {
  const lines = String(output).replace(ANSI, '').split('\n');
  const at = lines.findIndex((l) => l.includes(token));
  const from = Math.max(0, (at < 0 ? lines.length - 8 : at - 3));
  const slice = lines.slice(from, from + 10).join('\n');
  return sanitise(slice, ctx).slice(0, EXCERPT_MAX);
}

// ---------------------------------------------------------------------------------------------------------------
// Plants
// ---------------------------------------------------------------------------------------------------------------

export function plantDirs(root) {
  const base = join(root, 'gates/plants');
  if (!existsSync(base)) return [];
  return readdirSync(base, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();
}

/** The command the proof actually runs for a plant: the gate's CI command, unless the plant is an explicit wrapper. */
export const commandOf = (plant) => plant.command ?? plant.ciCommand;

/**
 * plant.json holds one object or an array of them; always returned as an array. Every plant declares the gate's
 * `ciCommand` (coverage binds it to ci.yml), and runs it itself: no plant may carry its own `command`, so the proof
 * cannot drift from what CI runs. (The one exception, the registry-credential `preflight` gate, was removed with the
 * private registry in #8.) An optional `prepare` command (for example a Storybook build) runs after the overlays.
 */
export function loadPlants(root, gate) {
  const file = join(root, 'gates/plants', gate, 'plant.json');
  if (!existsSync(file)) throw new Error(`no plant for gate '${gate}': ${file.slice(root.length + 1)} is missing`);
  const raw = JSON.parse(readFileSync(file, 'utf8'));
  const plants = Array.isArray(raw) ? raw : [raw];
  for (const p of plants) {
    if (p.gate !== gate) throw new Error(`plant.json for '${gate}' declares gate '${p.gate}'`);
    if (!p.ciCommand || !p.expectFailPattern) throw new Error(`plant for '${gate}' needs ciCommand and expectFailPattern`);
    if (p.command !== undefined) {
      throw new Error(`plant for '${gate}' must not override command: the proof runs ciCommand, exactly as CI does`);
    }
  }
  return plants;
}

const liveChildren = new Set();
/** Traced runs: each is the leader of its own process group (spawned detached), killed as a group. */
const liveGroups = new Set();
/** Per-leg trace directories still on disk (removed when the leg ends, or by the signal and exit path). */
const liveTraceDirs = new Set();

/**
 * Run the plant's optional `prepare` command (always `sh -c`, untraced), then its command with `runner`; a failing
 * prepare is the run's result and is flagged `prepareFailed`.
 */
async function runPrepared(plant, cwd, runner = run) {
  if (plant.prepare) {
    const prep = await run(plant.prepare, cwd);
    if (prep.status !== 0) return { ...prep, output: `prepare '${plant.prepare}' failed\n${prep.output}`, prepareFailed: true };
    const main = await runner(commandOf(plant), cwd);
    return { ...main, ms: prep.ms + main.ms };
  }
  return runner(commandOf(plant), cwd);
}

/** Kill every command started by `run`, and every traced run's whole process group (SIGINT/SIGTERM cleanup path). */
export function killChildren() {
  for (const c of liveChildren) c.kill('SIGKILL');
  for (const c of liveGroups) {
    try {
      process.kill(-c.pid, 'SIGKILL');
    } catch {
      // the group is already gone
    }
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Stage-traced runner (plan D3, research R4)
// ---------------------------------------------------------------------------------------------------------------

/**
 * Gates whose clean and planted runs use the stage-traced bash runner, so each run records its refusing stage. Every
 * other gate keeps `run()` (`sh -c`, not detached, no trace) and records `refusingStage: null`.
 */
export const STAGE_TRACED_GATES = new Set(['hygiene']);

const TRACE_MARKER = '+gate-proof-stage+ ';
const TRACE_VARS = ['PS4', 'BASH_XTRACEFD', 'BASH_ENV'];
/**
 * The run's BASH_ENV. The trace settings are shell variables, not exported: bash run as root ignores an inherited PS4,
 * and exported trace variables would reach every nested bash. BASH_ENV itself is unset so no child reads this file.
 */
const TRACE_ENV_TEXT = [`PS4='${TRACE_MARKER}'`, 'BASH_XTRACEFD=3', 'export -n PS4 BASH_XTRACEFD', 'unset BASH_ENV', 'set -x', ''].join('\n');

/** Write the per-leg trace environment file (mode 0600) in a fresh `gp-trace-` directory under the temp dir. */
function makeTraceEnv() {
  const dir = mkdtempSync(join(tmpdir(), 'gp-trace-'));
  liveTraceDirs.add(dir);
  const file = join(dir, 'bash-env.sh');
  writeFileSync(file, TRACE_ENV_TEXT, { mode: 0o600 });
  return { dir, file };
}

function removeTraceDir(dir) {
  rmSync(dir, { recursive: true, force: true });
  liveTraceDirs.delete(dir);
}

/** Remove every trace directory still registered (signal and exit path). */
export function removeTraceDirs() {
  for (const dir of [...liveTraceDirs]) removeTraceDir(dir);
}

/**
 * The traced runner's shell: a fixed path, never a PATH lookup (javascript:S4036). Only the runner is fixed; the run's
 * environment, PATH included, is the parent's, so ciCommand resolves its own commands as before.
 */
const TRACED_BASH = '/bin/bash';
/** BASH_XTRACEFD, which carries the trace on fd 3, needs bash 4.1 or later. */
const MIN_BASH = [4, 1];

/**
 * The version of TRACED_BASH as `major.minor` (BASH_VERSINFO), or null when it cannot be run or read. The probe's
 * environment has no trace variables, so a BASH_ENV in the parent never runs here.
 */
export function probeBashVersion() {
  const env = { ...process.env };
  for (const k of TRACE_VARS) delete env[k];
  const r = spawnSync(TRACED_BASH, ['-c', 'echo "${BASH_VERSINFO[0]}.${BASH_VERSINFO[1]}"'], { env, encoding: 'utf8', timeout: 10000 });
  const v = r.status === 0 ? String(r.stdout).trim() : '';
  return /^\d+\.\d+$/.test(v) ? v : null;
}

/** The problem when `version` (`major.minor` or null) cannot carry the stage trace, else null. */
function bashVersionProblem(version) {
  const m = /^(\d+)\.(\d+)$/.exec(String(version ?? ''));
  const ok = m && (Number(m[1]) > MIN_BASH[0] || (Number(m[1]) === MIN_BASH[0] && Number(m[2]) >= MIN_BASH[1]));
  return ok ? null : `stage tracing needs bash ${MIN_BASH.join('.')} or later at ${TRACED_BASH} (found ${m ? version : 'none'})`;
}

/**
 * `/bin/bash -c <command>`, detached into its own process group, with fd 3 a pipe read apart from stdout and stderr. The
 * output patterns are matched against is stdout and stderr only, byte for byte the command's own.
 */
function runTraced(command, cwd, bashEnv, live = null) {
  const t0 = Date.now();
  const env = { ...process.env };
  for (const k of TRACE_VARS) delete env[k];
  env.BASH_ENV = bashEnv;
  return new Promise((resolveRun) => {
    const child = spawn(TRACED_BASH, ['-c', command], { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe', 'pipe'] });
    liveGroups.add(child);
    live?.add(child);
    const chunks = [];
    const trace = [];
    let done = false;
    const finish = (status) => {
      if (done) return;
      done = true;
      liveGroups.delete(child);
      live?.delete(child);
      resolveRun({
        status, output: Buffer.concat(chunks).toString('utf8'), trace: Buffer.concat(trace).toString('utf8'), ms: Date.now() - t0,
        killed: child.gpKilled === true,
      });
    };
    child.stdout.on('data', (d) => chunks.push(d));
    child.stderr.on('data', (d) => chunks.push(d));
    child.stdio[3].on('data', (d) => trace.push(d));
    child.on('error', (err) => {
      chunks.push(Buffer.from(`cannot start ${TRACED_BASH}: ${err.message}\n`));
      finish(127);
    });
    child.on('close', (code, signal) => finish(code ?? (signal ? 128 : 1)));
  });
}

/**
 * The refusing stage of a traced run: the highest k such that stages 0 to k appear, in that order, as marker lines
 * whose text equals the stage exactly. fd 3 lines are untrusted: other lines, and lines out of order, are ignored.
 * Returns -1 when no stage appears.
 */
function tracedStage(trace, stages) {
  let k = -1;
  for (const line of String(trace).split('\n')) {
    if (k + 1 < stages.length && line.startsWith(TRACE_MARKER) && line.slice(TRACE_MARKER.length) === stages[k + 1]) k += 1;
  }
  return k;
}

const stagesOf = (plant) => commandOf(plant).split(' && ');

function run(command, cwd, env) {
  const t0 = Date.now();
  return new Promise((resolveRun) => {
    const child = spawn('sh', ['-c', command], { cwd, env: env ?? process.env, stdio: ['ignore', 'pipe', 'pipe'] });
    liveChildren.add(child);
    const chunks = [];
    child.stdout.on('data', (d) => chunks.push(d));
    child.stderr.on('data', (d) => chunks.push(d));
    child.on('close', (code, signal) => {
      liveChildren.delete(child);
      resolveRun({ status: code ?? (signal ? 128 : 1), output: Buffer.concat(chunks).toString('utf8'), ms: Date.now() - t0 });
    });
  });
}

function git(cwd, args) {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 1 << 26 });
  return { status: r.status ?? 1, out: r.stdout ?? '', err: r.stderr ?? '' };
}

/**
 * Apply one anchored edit: the single occurrence of `find` becomes `replace`. Fails when the anchor is missing or
 * ambiguous (more than one occurrence) or when the edit changes nothing, so unrelated edits to the same file never
 * invalidate a plant (no whole-file pinning) but a plant can never silently plant nothing or the wrong place.
 */
export function applyEdit(text, edit, target) {
  if (typeof edit?.find !== 'string' || edit.find === '' || typeof edit.replace !== 'string') {
    throw new Error(`plant edit for ${target} needs string find (non-empty) and replace`);
  }
  if (edit.find === edit.replace) throw new Error(`plant edit for ${target} changes nothing (find equals replace)`);
  const at = text.indexOf(edit.find);
  if (at < 0) throw new Error(`plant anchor not found in ${target}: ${JSON.stringify(edit.find)}; update the plant's find`);
  if (text.indexOf(edit.find, at + 1) >= 0) {
    throw new Error(`plant anchor is ambiguous in ${target}: ${JSON.stringify(edit.find)} occurs more than once; lengthen the find`);
  }
  return text.slice(0, at) + edit.replace + text.slice(at + edit.find.length);
}

/**
 * Push onto `created` every ancestor directory of `target` (repository-relative) below `cwd` that does not exist yet,
 * so restorePlant can remove what the plant created and nothing that was there before.
 */
function recordMissingDirs(cwd, target, created) {
  const missing = [];
  for (let d = dirname(target); d !== '.' && d !== '/' && d !== ''; d = dirname(d)) {
    if (existsSync(join(cwd, d))) break;
    missing.unshift(d);
  }
  created.push(...missing);
}

/**
 * Apply overlays in `cwd`; returns the targets that were written so they can be restored. `created` (optional)
 * receives the directories a `source` or `generator` overlay is about to create (they did not exist before it ran).
 */
export async function applyPlant(cwd, plantRoot, plant, created = []) {
  const written = [];
  for (const o of plant.overlays ?? []) {
    if (!Array.isArray(o.edits) && (o.source || o.generator)) recordMissingDirs(cwd, o.target, created);
    if (Array.isArray(o.edits)) {
      const target = join(cwd, o.target);
      if (!existsSync(target)) throw new Error(`plant target missing: ${o.target}`);
      let text = readFileSync(target, 'utf8');
      for (const edit of o.edits) text = applyEdit(text, edit, o.target);
      writeFileSync(target, text);
      written.push(o.target);
    } else if (o.source) {
      const target = join(cwd, o.target);
      mkdirSync(dirname(target), { recursive: true });
      copyFileSync(join(plantRoot, plant.gate, o.source), target);
      written.push(o.target);
    } else if (o.generator) {
      const r = await run(o.generator, cwd);
      if (r.status !== 0) throw new Error(`plant generator failed for ${plant.gate}: ${o.target}`);
      written.push(o.target);
    }
    // an overlay with neither edits, source nor generator is descriptive: the plant command is self-contained.
  }
  return written;
}

/**
 * Put every written target back: tracked files from HEAD, untracked ones removed. Git must answer; when it cannot
 * (for example "dubious ownership" in a container whose checkout belongs to another user) this throws rather than
 * guess, because guessing "untracked" would delete a tracked source file.
 */
export function restorePlant(cwd, targets, created = []) {
  for (const t of targets) {
    const listed = git(cwd, ['--literal-pathspecs', 'ls-files', '--', t]);
    if (listed.status !== 0) throw new Error(`cannot restore ${t}: git ls-files exited ${listed.status}: ${listed.err.trim()}`);
    if (listed.out.trim() === '') {
      rmSync(join(cwd, t), { force: true });
      continue;
    }
    const back = git(cwd, ['--literal-pathspecs', 'checkout', 'HEAD', '--', t]);
    if (back.status !== 0) throw new Error(`cannot restore ${t}: git checkout exited ${back.status}: ${back.err.trim()}`);
  }
  // Directories the plant created, deepest first whatever the push order; only once empty, so nothing else is lost.
  const depth = (d) => d.split('/').length;
  for (const d of [...created].sort((a, b) => depth(b) - depth(a))) {
    const abs = join(cwd, d);
    if (existsSync(abs) && readdirSync(abs).length === 0) rmdirSync(abs);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Run records (data-model.md Run record, Proof fragment) and the identity checks of plan D7
// ---------------------------------------------------------------------------------------------------------------

const CLEAN_RUN_KEYS = ['id', 'exit', 'ms', 'startMs', 'worker', 'refusingStage'];
const PLANTED_RUN_KEYS = ['id', 'expectFailPattern', 'exit', 'ms', 'startMs', 'worker', 'refusingStage', 'matched'];

/** Fragment order of `runs`: the clean run first, then the planted runs in ascending plant id. */
const runOrder = (a, b) => (a.id === 'clean' ? -1 : b.id === 'clean' ? 1 : a.id - b.id);

/**
 * The run checks of a fragment against its plants (FR-004, FR-009), shared by `runLeg` and `assemble`, which prefixes
 * each problem with the gate. Exactly one clean run with exit 0; exactly one run per plant index, with that plant's
 * expectFailPattern, an exit of at least 1 and `matched: true`; no other run; for a stage-traced gate, every planted
 * run names a refusing stage: `"prepare"` or the index of one of the stages of its `ciCommand`. Returns the problems,
 * empty when every check holds.
 * @param {{runs: unknown, jobs: unknown, plants: {ciCommand?: string, expectFailPattern: string}[], traced: boolean}} o
 */
export function runProblems({ runs, jobs, plants, traced }) {
  const problems = [];
  if (jobs === undefined) problems.push('jobs missing');
  else if (!Number.isInteger(jobs) || jobs < 1 || jobs > 32) problems.push(`jobs must be an integer from 1 to 32, got ${jobs}`);
  if (!Array.isArray(runs)) return [...problems, 'runs missing'];
  const cleans = runs.filter((r) => r?.id === 'clean');
  if (cleans.length !== 1) problems.push(`expected exactly one clean run, got ${cleans.length}`);
  for (const c of cleans) if (c.exit !== 0) problems.push(`clean run exited ${c.exit}`);
  const byId = new Map();
  for (const r of runs) {
    const allowed = r?.id === 'clean' ? CLEAN_RUN_KEYS : PLANTED_RUN_KEYS;
    for (const key of Object.keys(r ?? {})) if (!allowed.includes(key)) problems.push(`run ${r.id} has key '${key}' its shape does not allow`);
    if (r?.id === 'clean') continue;
    if (!Number.isInteger(r?.id) || r.id < 0 || r.id >= plants.length) {
      problems.push(`unknown run ${r?.id}`);
      continue;
    }
    byId.set(r.id, [...(byId.get(r.id) ?? []), r]);
  }
  plants.forEach((plant, id) => {
    const label = `${id} '${plant.expectFailPattern}'`;
    const got = byId.get(id) ?? [];
    if (got.length === 0) {
      problems.push(`run missing for plant ${label}`);
      return;
    }
    if (got.length > 1) problems.push(`run duplicated for plant ${label}`);
    for (const r of got) {
      if (r.expectFailPattern !== plant.expectFailPattern) {
        problems.push(`run ${id} expectFailPattern '${r.expectFailPattern}' differs from plant '${plant.expectFailPattern}'`);
      }
      if (r.exit === 0) problems.push(`planted run ${label} exited 0`);
      else if (!Number.isInteger(r.exit) || r.exit < 1) problems.push(`planted run ${label} exited ${r.exit}`);
      if (r.matched !== true) problems.push(`planted run ${label} not matched`);
      if (traced && (r.refusingStage === null || r.refusingStage === undefined)) problems.push(`no refusing stage in the trace of plant ${id}`);
      else if (traced && r.refusingStage !== 'prepare') {
        const n = String(commandOf(plant) ?? '').split(' && ').length;
        if (!Number.isInteger(r.refusingStage) || r.refusingStage < 0 || r.refusingStage >= n) {
          problems.push(`refusing stage ${r.refusingStage} of plant ${id} is out of range (${n} stages)`);
        }
      }
    }
  });
  return [...new Set(problems)];
}

/**
 * Leg options (data-model.md Leg options) from their raw command-line values (strings, or undefined when absent).
 * `--jobs` is an integer from 1 to 32 (default 1); `--deadline-ms` an integer > 0 (default none). `--jobs` > 1 and
 * `--deadline-ms` need the stage-traced runner. Returns the parsed values and the problems (contracts/leg-cli.md).
 * @param {{gate: string, jobs?: string, deadlineMs?: string}} o
 */
export function legOptions({ gate, jobs, deadlineMs }) {
  const problems = [];
  let n = 1;
  let deadline = null;
  if (jobs !== undefined) {
    if (/^\d+$/.test(String(jobs)) && Number(jobs) >= 1 && Number(jobs) <= 32) n = Number(jobs);
    else problems.push(`--jobs must be an integer from 1 to 32, got ${jobs}`);
  }
  if (deadlineMs !== undefined) {
    if (/^\d+$/.test(String(deadlineMs)) && Number(deadlineMs) > 0) deadline = Number(deadlineMs);
    else problems.push(`--deadline-ms must be an integer greater than 0, got ${deadlineMs}`);
  }
  if (!STAGE_TRACED_GATES.has(gate) && (n > 1 || deadline !== null)) problems.push(`--jobs > 1 and --deadline-ms need the stage-traced runner; gate ${gate} has none`);
  return { jobs: n, deadlineMs: deadline, problems };
}

/**
 * One proof leg for one gate in `cwd`: the clean run, then each plant applied, its planted run, and the plant
 * restored. Returns the fragment, with one run record per run (`runs`) and `jobs`, and the problems. `onRun(record,
 * command)` is called as each run ends, so a caller can log it. A stage-traced gate (STAGE_TRACED_GATES) runs its clean
 * and planted commands with the traced bash runner and records each run's refusing stage; its trace file is removed
 * when the leg ends.
 *
 * With `jobs` 1 (the default) everything runs one after another, in place in `cwd`. With `jobs` N > 1 (stage-traced
 * gates only, plan D1) the checkout must be clean (D2); N worktrees of HEAD are made once under
 * proof-output/worktrees/gp-pool-*; worker 0 runs the clean run in `cwd` and then plants in w0, workers 1 to N-1 take
 * plants in their worktrees from the start, all from one queue in plant.json order; after each restore the worktree
 * must be clean again (D4). `deadlineMs` (stage-traced gates only, D5) kills every live run's process group when
 * reached and fails the leg, naming the unfinished runs. The pool and the trace file are removed on every exit path.
 * A stage-traced gate first probes /bin/bash (`probeBash`, once per leg) and refuses the leg before any run when it is
 * older than 4.1, which has no BASH_XTRACEFD.
 * Throws (after restoring) when a plant cannot be applied or restored.
 * @param {{cwd: string, gate: string, ctx?: object, local?: boolean, onRun?: (run: object, command: string) => void,
 *   jobs?: number, deadlineMs?: number|null, probeBash?: () => string|null}} o
 */
export async function runLeg({ cwd, gate, ctx = {}, local = false, onRun = () => {}, jobs = 1, deadlineMs = null, probeBash = probeBashVersion }) {
  const t0 = Date.now();
  const plants = loadPlants(cwd, gate);
  const traced = STAGE_TRACED_GATES.has(gate);
  if (!Number.isInteger(jobs) || jobs < 1 || jobs > 32) return { fragment: null, problems: [`--jobs must be an integer from 1 to 32, got ${jobs}`] };
  if (!traced && (jobs > 1 || deadlineMs !== null)) {
    return { fragment: null, problems: [`--jobs > 1 and --deadline-ms need the stage-traced runner; gate ${gate} has none`] };
  }
  if (traced) {
    const tooOld = bashVersionProblem(probeBash());
    if (tooOld) return { fragment: null, problems: [tooOld] };
  }
  if (jobs > 1) {
    const st = git(cwd, ['status', '--porcelain']);
    if (st.status !== 0 || st.out.trim() !== '') return { fragment: null, problems: ['checkout not clean; commit first (--jobs > 1 runs plants in worktrees of HEAD)'] };
  }
  const trace = traced ? makeTraceEnv() : null;
  let pool = null;
  try {
    if (jobs > 1) pool = makePool(cwd, jobs, ctx);
    return await legRuns({ cwd, gate, ctx, local, onRun, plants, traced, trace, jobs, deadlineMs, t0, dirs: pool ? pool.wts : [cwd] });
  } finally {
    if (pool) removePool(pool);
    if (trace) removeTraceDir(trace.dir);
  }
}

/** N pristine worktrees of HEAD, `<base>/w<k>`, under a fresh proof-output/worktrees/gp-pool-* base (plan D1). */
function makePool(root, n, ctx) {
  const parent = join(root, 'proof-output', 'worktrees');
  mkdirSync(parent, { recursive: true });
  const base = mkdtempSync(join(parent, 'gp-pool-'));
  const wts = [];
  activeWorktrees.set(base, { root, wts });
  const pool = { root, base, wts };
  for (let k = 0; k < n; k += 1) {
    const wt = join(base, `w${k}`);
    const add = git(root, ['worktree', 'add', '--detach', wt, 'HEAD']);
    if (add.status !== 0) {
      removePool(pool);
      throw new Error(`git worktree add failed: ${sanitise(add.err, ctx)}`);
    }
    wts.push(wt);
  }
  return pool;
}

function removePool({ root, base, wts }) {
  for (const wt of wts) git(root, ['worktree', 'remove', '--force', wt]);
  git(root, ['worktree', 'prune']);
  rmSync(base, { recursive: true, force: true });
  activeWorktrees.delete(base);
}

/** The run's label in the deadline message: `clean`, or `<id> '<expectFailPattern>'`. */
const unfinishedLabel = (plants, id) => (id === 'clean' ? 'clean' : `${id} '${plants[id].expectFailPattern}'`);

async function legRuns({ cwd, gate, ctx, local, onRun, plants, traced, trace, jobs, deadlineMs, t0, dirs }) {
  const plantRoot = join(cwd, 'gates/plants');
  const runs = [];
  const problems = [];
  const planted = [];
  const pending = new Set(['clean', ...plants.keys()]);
  // Every live traced run of this leg; the deadline kills each one's whole process group.
  const live = new Set();
  const state = { deadline: false };
  const runner = traced
    ? (c, d) => (state.deadline ? { status: 128, output: '', trace: '', ms: 0, killed: true } : runTraced(c, d, trace.file, live))
    : run;
  // Trace directory and worktree paths never reach a record, a log line or a problem (constitution VII).
  const hideTrace = (text) => (trace ? String(text).split(trace.dir).join('<trace>') : String(text));
  const ctxIn = (dir) => (dir === cwd ? ctx : { ...ctx, cwd: dir, repoRoot: [ctx.repoRoot ?? [], ctx.cwd ?? cwd].flat() });
  let timer = null;
  if (deadlineMs !== null) {
    timer = setTimeout(() => {
      state.deadline = true;
      for (const child of live) {
        child.gpKilled = true;
        try {
          process.kill(-child.pid, 'SIGKILL');
        } catch {
          // the group is already gone
        }
      }
    }, deadlineMs);
  }

  let cleanOutput = '';
  const cleanRun = async () => {
    const startMs = Date.now() - t0;
    const clean = await runPrepared(plants[0], cwd, runner);
    if (clean.killed) return;
    pending.delete('clean');
    cleanOutput = clean.output;
    let cleanStage = null;
    if (traced && !clean.prepareFailed) {
      const stages = stagesOf(plants[0]);
      const k = tracedStage(clean.trace, stages);
      if (clean.status === 0 && k + 1 !== stages.length) problems.push(`clean run trace shows ${k + 1} of ${stages.length} stages`);
      if (clean.status !== 0 && k >= 0) cleanStage = k;
    }
    const record = { id: 'clean', exit: clean.status, ms: clean.ms, startMs, worker: 0, refusingStage: cleanStage };
    runs.push(record);
    onRun(record, commandOf(plants[0]));
    if (clean.status !== 0) {
      const tail = sanitise(hideTrace(clean.output).replace(ANSI, '').trimEnd().split('\n').slice(-25).join('\n'), ctx).slice(-EXCERPT_MAX);
      problems.unshift(`clean run exited ${clean.status}; last output (sanitised):\n${tail}`);
    }
    if (!plants.every((p) => !clean.output.includes(p.expectFailPattern))) problems.push('a plant token appears in the clean output');
  };

  /** One plant in `dir` by worker `w`; returns false when the worker must stop (its worktree is not clean). */
  const plantRun = async ({ plant, id }, w, dir) => {
    let written = [];
    const created = [];
    try {
      written = await applyPlant(dir, plantRoot, plant, created);
      if (state.deadline) return false;
      const startMs = Date.now() - t0;
      const r = await runPrepared(plant, dir, runner);
      if (r.killed) return false;
      pending.delete(id);
      const matched = r.output.includes(plant.expectFailPattern);
      let refusingStage = null;
      if (traced) {
        const k = r.prepareFailed ? 'prepare' : tracedStage(r.trace, stagesOf(plant));
        refusingStage = k === -1 ? null : k;
      }
      const record = { id, expectFailPattern: plant.expectFailPattern, exit: r.status, ms: r.ms, startMs, worker: w, refusingStage, matched };
      planted.push({ id, plant, r, matched, ctx: ctxIn(dir) });
      runs.push(record);
      onRun(record, commandOf(plant));
    } finally {
      restorePlant(dir, written, created);
    }
    if (dir !== cwd) {
      const st = git(dir, ['status', '--porcelain']);
      if (st.status !== 0 || st.out.trim() !== '') {
        problems.push(`worktree not clean after restoring plant ${id}`);
        return false;
      }
    }
    return true;
  };

  const queue = plants.map((plant, id) => ({ plant, id }));
  const errors = [];
  const worker = async (w) => {
    try {
      if (w === 0) await cleanRun();
      while (!state.deadline && errors.length === 0 && queue.length > 0) {
        if (!(await plantRun(queue.shift(), w, dirs[w]))) return;
      }
    } catch (err) {
      errors.push(err);
    }
  };
  try {
    await Promise.all(dirs.map((_, w) => worker(w)));
  } finally {
    if (timer) clearTimeout(timer);
  }
  if (errors.length) throw errors[0];
  if (state.deadline) {
    const unfinished = [...pending].sort(runOrderOfIds).map((id) => unfinishedLabel(plants, id));
    return { fragment: null, problems: [`deadline reached; unfinished: ${unfinished.join(', ')}`, ...problems] };
  }

  runs.sort(runOrder);
  planted.sort((a, b) => a.id - b.id);
  // The clean exit has its own problem above, with the output tail.
  problems.push(...runProblems({ runs, jobs, plants, traced }).filter((p) => !p.startsWith('clean run exited ')));
  let cleanAfter = true;
  if (local) {
    const st = git(cwd, ['status', '--porcelain']);
    cleanAfter = st.status === 0 && st.out.trim() === '';
    if (!cleanAfter) problems.push(`worktree not clean after restore: ${sanitise(st.out.trim().slice(0, 200), ctx)}`);
  }
  const fragment = {
    gate,
    cleanExit: runs[0]?.id === 'clean' ? runs[0].exit : null,
    plantedExit: Math.min(...planted.map((p) => p.r.status)),
    patternMatched: planted.every((p) => p.matched),
    tokenAbsentFromCleanOutput: plants.every((p) => !cleanOutput.includes(p.expectFailPattern)),
    durationMs: Date.now() - t0,
    excerpt: planted.map((p) => excerptAround(hideTrace(p.r.output), p.plant.expectFailPattern, p.ctx)).join('\n---\n').slice(0, EXCERPT_MAX),
    jobs,
    runs,
    ...(local ? { localWorktreeCleanAfterRestore: cleanAfter } : {}),
  };
  return { fragment, problems };
}

/** `clean` first, then plant ids ascending (the order of the deadline message). */
const runOrderOfIds = (a, b) => (a === 'clean' ? -1 : b === 'clean' ? 1 : a - b);

// ---------------------------------------------------------------------------------------------------------------
// Coverage
// ---------------------------------------------------------------------------------------------------------------

/** Step id that marks the one step of a gate job whose exit status IS the gate (coverage binds it to the plant). */
export const GATING_STEP_ID = 'gate';

/** Keys a gating step may carry: anything else (working-directory, shell, if, continue-on-error, uses, ...) can change what the exit status means. */
const GATING_STEP_KEYS = new Set(['id', 'name', 'run', 'env']);
const ALL_STEP_KEYS = new Set(['name', 'env', 'run']);
/** `defaults.run` keys that would change how a gating step runs (plan D10). */
const RUN_DEFAULT_KEYS = ['shell', 'working-directory'];
/** The one aggregation command of the `all` job: prints each need's result, fails unless every one is success. */
export const ALL_RUN = [
  `echo "$NEEDS" | jq -r 'to_entries[] | "\\(.key): \\(.value.result)"'`,
  `echo "$NEEDS" | jq -e 'length > 0 and all(.[]; .result == "success")' > /dev/null`,
].join('\n');
export const ALL_NEEDS_ENV = '${{ toJSON(needs) }}';

export const DORMANT_FILE = 'gates/dormant.json';

/** Dormant gate ids from gates/dormant.json (an object keyed by gate id under `gates`); [] when the file is absent. */
export function dormantGates(root) {
  const file = join(root, DORMANT_FILE);
  if (!existsSync(file)) return [];
  const gates = JSON.parse(readFileSync(file, 'utf8')).gates;
  if (!gates || typeof gates !== 'object' || Array.isArray(gates)) throw new Error(`${DORMANT_FILE}: "gates" must be an object keyed by gate id`);
  for (const [id, why] of Object.entries(gates)) {
    if (typeof why !== 'string' || why.trim() === '') throw new Error(`${DORMANT_FILE}: gate '${id}' needs a reason`);
    if (!/#\d+/.test(why)) throw new Error(`${DORMANT_FILE}: gate '${id}': the reason must name an issue (#N) that blocks it`);
    if (why.trim().length < 20) throw new Error(`${DORMANT_FILE}: gate '${id}': the reason must be at least a sentence (20 characters)`);
  }
  return Object.keys(gates).sort();
}

/** Plant directories that count as coverage: every directory under gates/plants that is not dormant. */
export const activePlantDirs = (root) => {
  const dormant = new Set(dormantGates(root));
  return plantDirs(root).filter((d) => !dormant.has(d));
};

/**
 * A dormant gate keeps its plant directory (reference for re-activation) but has no job and no proof leg, so it can
 * never count as coverage. Problems: a dormant id without a plant directory (a stale list), and a dormant id that is
 * still a job or a matrix entry (re-activate it by removing it from the list, never by leaving it in both).
 */
export function dormantProblems({ doc, allPlantDirs, dormant }) {
  const problems = [];
  const jobs = doc?.jobs ?? {};
  const matrixIds = Object.keys(jobs).filter((id) => PROOF_LEG_JOB.test(id))
    .flatMap((id) => (Array.isArray(jobs[id]?.strategy?.matrix?.gate) ? jobs[id].strategy.matrix.gate.map(String) : []));
  for (const id of dormant) {
    if (!allPlantDirs.includes(id)) problems.push(`dormant gate '${id}' has no gates/plants/${id} directory; remove it from ${DORMANT_FILE}`);
    if (id in jobs) problems.push(`dormant gate '${id}' still has a job; to re-activate it remove it from ${DORMANT_FILE}`);
    if (matrixIds.includes(id)) problems.push(`dormant gate '${id}' is still in a proof-leg matrix`);
  }
  return problems;
}

const asList = (v) => (Array.isArray(v) ? v.map(String) : v === undefined || v === null ? [] : [String(v)]);

/**
 * Pure coverage check. Gate ids come from JOB IDS (minus NON_GATE_JOBS) and the proof-leg `matrix.gate` list; display
 * names are never read. The plant set is the ACTIVE one: gates/plants directories minus the dormant list
 * (gates/dormant.json, see `dormantProblems`). Also checked: `all.needs` is exactly the gate jobs plus the proof-leg jobs
 * and proof, and every gate's
 * `ciCommand` (from its plants) equals the `run:` of the one step with `id: gate` in that gate job, which must carry
 * no `if:`. No workflow or gate-job `defaults.run` may set `shell` or `working-directory`, and no gate job may set
 * `container:` (plan D10). Returns the list of problems, empty when coverage holds.
 * @param {{doc: object, plantDirs: string[], fragmentIds?: string[]|null, ciCommands?: Record<string, string[]>|null}} o
 */
export function coverageProblems({ doc, plantDirs: plants, fragmentIds = null, ciCommands = null }) {
  const problems = [];
  const jobs = doc?.jobs ?? {};
  const jobIds = Object.keys(jobs).filter((id) => !isNonGateJob(id));
  const legIds = Object.keys(jobs).filter((id) => PROOF_LEG_JOB.test(id));
  for (const ex of NON_GATE_JOBS) if (!(ex in jobs)) problems.push(`job '${ex}' is missing from the workflow`);
  if (legIds.length === 0) problems.push("no proof-leg job ('proof-leg' or 'proof-leg-<class>') in the workflow");
  const matrixIds = [];
  const legOf = new Map();
  for (const leg of legIds) {
    const matrix = jobs[leg]?.strategy?.matrix?.gate;
    if (!Array.isArray(matrix)) {
      problems.push(`job '${leg}' has no matrix.gate list`);
      continue;
    }
    for (const g of matrix.map(String)) {
      matrixIds.push(g);
      legOf.set(g, leg);
    }
  }
  const sets = [['gate job ids', jobIds], ['matrix.gate', matrixIds], ['gates/plants dirs', plants]];
  if (fragmentIds) sets.push(['fragments', fragmentIds]);
  for (const [name, ids] of sets) {
    const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
    if (dup.length) problems.push(`${name} are not pairwise distinct: ${[...new Set(dup)].join(', ')}`);
  }
  const base = new Set(jobIds);
  for (const [name, ids] of sets.slice(1)) {
    const s = new Set(ids);
    const missing = [...base].filter((x) => !s.has(x));
    const extra = [...s].filter((x) => !base.has(x));
    if (missing.length) problems.push(`${name} lacks: ${missing.join(', ')} (present as gate job ids)`);
    if (extra.length) problems.push(`${name} has extra: ${extra.join(', ')} (not gate job ids)`);
  }
  if ('all' in jobs) {
    const needs = asList(jobs.all?.needs);
    const want = new Set([...jobIds, ...legIds, 'proof']);
    const have = new Set(needs);
    if (needs.length !== have.size) problems.push(`job 'all' needs are not pairwise distinct: ${needs.join(', ')}`);
    const missing = [...want].filter((x) => !have.has(x));
    const extra = [...have].filter((x) => !want.has(x));
    if (missing.length) problems.push(`job 'all' needs lacks: ${missing.join(', ')} (every gate job, every proof-leg job and proof must be required)`);
    if (extra.length) problems.push(`job 'all' needs has extra: ${extra.join(', ')} (not a gate job, proof-leg job or proof)`);
  }
  // Plan D10: a gating step runs under the runner's default `bash -e {0}`, which the proof's traced runner mirrors. No
  // workflow or gate-job default may change its shell or directory, and no gate job may run in a container.
  const runDefaults = (holder) => (holder?.defaults?.run && typeof holder.defaults.run === 'object' ? holder.defaults.run : {});
  for (const key of RUN_DEFAULT_KEYS) {
    if (key in runDefaults(doc)) problems.push(`workflow defaults.run.${key} must not be set (gating steps run under the runner's default bash -e {0})`);
  }
  for (const id of jobIds) {
    const job = jobs[id];
    if (!job || typeof job !== 'object') continue;
    for (const key of RUN_DEFAULT_KEYS) {
      if (key in runDefaults(job)) problems.push(`job '${id}' must not set defaults.run.${key} (its gating step runs under the runner's default bash -e {0})`);
    }
    if ('container' in job) problems.push(`job '${id}' must not set container: (its gating step runs on the runner itself, under its default bash -e {0})`);
  }
  for (const [id, job] of Object.entries(jobs)) {
    if (job && typeof job === 'object' && 'continue-on-error' in job) {
      problems.push(`job '${id}' must not set continue-on-error (any value, including an expression)`);
    }
  }
  if ('all' in jobs) {
    const all = jobs.all;
    if (String(all.if ?? '').trim() !== 'always()') problems.push("job 'all' must have `if: always()` so a failed need cannot skip it into a pass");
    const steps = all.steps ?? [];
    if (steps.length !== 1) problems.push(`job 'all' must have exactly one step (found ${steps.length})`);
    else {
      const [st] = steps;
      if (String(st.run ?? '').trim() !== ALL_RUN) problems.push("job 'all' step must run exactly the jq all-success check on $NEEDS");
      if (st.env?.NEEDS !== ALL_NEEDS_ENV) problems.push("job 'all' step must set NEEDS to ${{ toJSON(needs) }}");
      if ('if' in st) problems.push("job 'all' step must not have an 'if:'");
      if ('continue-on-error' in st) problems.push("job 'all' step must not set continue-on-error");
      const extra = Object.keys(st).filter((k) => !ALL_STEP_KEYS.has(k) && k !== 'if' && k !== 'continue-on-error');
      if (extra.length) problems.push(`job 'all' step has disallowed keys: ${extra.join(', ')}`);
    }
  }
  if (ciCommands) {
    for (const id of jobIds) {
      const declared = [...new Set(ciCommands[id] ?? [])];
      if (declared.length !== 1) {
        problems.push(`gates/plants/${id}: plants must declare exactly one distinct ciCommand (found ${declared.length})`);
        continue;
      }
      const steps = (jobs[id]?.steps ?? []).filter((st) => st?.id === GATING_STEP_ID);
      if (steps.length !== 1) {
        problems.push(`job '${id}' must have exactly one step with id '${GATING_STEP_ID}' (found ${steps.length})`);
        continue;
      }
      const [step] = steps;
      if (String(step.run ?? '').trim() !== declared[0]) {
        problems.push(`job '${id}' gating step runs ${JSON.stringify(String(step.run ?? '').trim())} but the plant's ciCommand is ${JSON.stringify(declared[0])}`);
      }
      if ('if' in step) problems.push(`job '${id}' gating step must not have an 'if:' (a skipped gate would pass)`);
      const extraKeys = Object.keys(step).filter((k) => !GATING_STEP_KEYS.has(k) && k !== 'if' && k !== 'continue-on-error');
      if (extraKeys.length) problems.push(`job '${id}' gating step has disallowed keys: ${extraKeys.join(', ')} (allowed: id, name, run, env)`);
      if ('continue-on-error' in step) problems.push(`job '${id}' gating step must not set continue-on-error`);
    }
  }
  return problems;
}

export function fragmentIdsIn(dir) {
  if (!dir || !existsSync(dir)) return null;
  const ids = readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
  return ids.length ? ids.sort() : null;
}

export async function coverageCheck(root, fragmentsDir) {
  const { parse } = await import('yaml');
  const doc = parse(readFileSync(join(root, '.github/workflows/ci.yml'), 'utf8'));
  let dormant;
  try {
    dormant = dormantGates(root);
  } catch (err) {
    return [err.message];
  }
  const dormantSet = new Set(dormant);
  const dirs = plantDirs(root).filter((d) => !dormantSet.has(d));
  const dormantFound = dormantProblems({ doc, allPlantDirs: plantDirs(root), dormant });
  const ciCommands = {};
  for (const gate of dirs) {
    try {
      ciCommands[gate] = loadPlants(root, gate).map((p) => p.ciCommand);
    } catch (err) {
      return [`gates/plants/${gate}: ${err.message}`];
    }
  }
  return [...dormantFound, ...coverageProblems({ doc, plantDirs: dirs, fragmentIds: fragmentIdsIn(fragmentsDir), ciCommands })];
}

// ---------------------------------------------------------------------------------------------------------------
// Assemble
// ---------------------------------------------------------------------------------------------------------------

export function readFragments(dir) {
  if (!existsSync(dir)) throw new Error(`fragments directory not found: ${dir}`);
  const files = readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
  if (files.length === 0) throw new Error(`no fragments in ${dir}`);
  return files.map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')));
}

export const invariantOk = (g) =>
  g.cleanExit === 0 && Number.isInteger(g.plantedExit) && g.plantedExit >= 1 && g.patternMatched === true &&
  g.tokenAbsentFromCleanOutput === true && g.localWorktreeCleanAfterRestore !== false;

/** A gate's slowest run, `clean (<ms> ms)` or `plant <id> (<ms> ms)`; with jobs > 1 its ms is contended wall time. */
function slowestRun(g) {
  const runs = Array.isArray(g.runs) ? g.runs : [];
  if (runs.length === 0) return '-';
  const top = runs.reduce((a, b) => (b.ms > a.ms ? b : a));
  return `${top.id === 'clean' ? 'clean' : `plant ${top.id}`} (${top.ms} ms${g.jobs > 1 ? ', contended wall time' : ''})`;
}

export function renderProofMd(record) {
  const rows = record.gates.map((g) =>
    `| ${g.gate} | ${g.cleanExit} | ${g.plantedExit} | ${g.patternMatched} | ${g.tokenAbsentFromCleanOutput} | ${g.durationMs} | ${slowestRun(g)} |`);
  return [
    '# Gate proof record',
    '',
    `Verdict: **${record.verdict}**. Commit \`${record.commit}\` (${record.snapshotOf === 'parent'
      ? 'a snapshot of the parent commit, informational only; CI evidence is the green `Gate: proof` on the PR head'
      : 'the commit the proof ran against'}).`,
    '',
    `Rendering image: \`${record.image}\``,
    `Generated: ${record.generatedAt}`,
    '',
    '| Gate | Clean exit | Planted exit | Token in planted output | Token absent from clean output | Duration (ms) | Slowest run |',
    '|---|---|---|---|---|---|---|',
    ...rows,
    '',
  ].join('\n');
}

/** Build the record object from fragments. `verdict` is 'pass' only when every invariant holds. */
export function buildRecord({ fragments, commit, snapshotOf, image, now = new Date() }) {
  const gates = [...fragments].sort((a, b) => a.gate.localeCompare(b.gate));
  const verdict = gates.every(invariantOk) ? 'pass' : 'fail';
  return { schemaVersion: 2, commit, snapshotOf, image, generatedAt: now.toISOString(), verdict, gates };
}

export async function validateRecord(root, record) {
  const { default: Ajv2020 } = await import('ajv/dist/2020.js');
  const ajv = new Ajv2020({ allErrors: true });
  ajv.addFormat('date-time', /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/);
  const validate = ajv.compile(JSON.parse(readFileSync(join(root, SCHEMA_PATH), 'utf8')));
  return validate(record) ? [] : validate.errors.map((e) => `${e.instancePath || '/'} ${e.message}`);
}

/** Fail-closed hygiene re-scan of candidate files via the repository's own scanner. */
export function hygieneScan(root, files) {
  const stage = files.map((f) => resolve(f));
  const args = ['scripts/check-hygiene.mjs', '--scan-dir', dirname(stage[0]), ...stage.flatMap((f) => ['--record', f])];
  const r = spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8' });
  return { ok: r.status === 0, output: `${r.stdout ?? ''}${r.stderr ?? ''}` };
}

function visualImage(root) {
  const m = /^IMAGE='([^']+)'/m.exec(readFileSync(join(root, 'scripts/visual.sh'), 'utf8'));
  if (!m) throw new Error('cannot read the pinned image from scripts/visual.sh');
  return m[1];
}

/**
 * Merge fragments into proof-record.json and PROOF.md. Nothing lands in `outDir` unless coverage, the schema and
 * the hygiene re-scan all pass (fail closed). Returns {ok, problems}.
 */
export async function assemble({ root, fragmentsDir, outDir, snapshotOf, commit }) {
  const problems = [];
  let fragments;
  try {
    fragments = readFragments(fragmentsDir);
  } catch (err) {
    return { ok: false, problems: [err.message] };
  }
  problems.push(...(await coverageCheck(root, fragmentsDir)).map((p) => `coverage: ${p}`));
  const sha = commit ?? git(root, ['rev-parse', 'HEAD']).out.trim();
  const record = buildRecord({ fragments, commit: sha, snapshotOf, image: visualImage(root) });
  if (record.verdict !== 'pass') problems.push('verdict is fail: an invariant does not hold for at least one gate');
  // Run checks against the checkout's plants (plan D7). A gate without plants is a coverage problem, reported above.
  for (const g of fragments) {
    let plants;
    try {
      plants = loadPlants(root, g.gate);
    } catch {
      continue;
    }
    const found = runProblems({ runs: g.runs, jobs: g.jobs, plants, traced: STAGE_TRACED_GATES.has(g.gate) });
    problems.push(...found.map((p) => `${g.gate}: ${p}`));
  }
  problems.push(...(await validateRecord(root, record)).map((p) => `schema: ${p}`));
  if (problems.length) return { ok: false, problems };
  const stage = mkdtempSync(join(tmpdir(), 'gp-stage-'));
  try {
    const rec = join(stage, 'proof-record.json');
    const md = join(stage, 'PROOF.md');
    writeFileSync(rec, `${JSON.stringify(record, null, 2)}\n`);
    writeFileSync(md, renderProofMd(record));
    // The record is JSON, so quotes inside an excerpt are escaped and a quoted-value pattern would not match.
    // Scan the decoded excerpts as plain text too.
    const decoded = join(stage, 'excerpts.txt');
    writeFileSync(decoded, record.gates.map((g) => g.excerpt).join('\n'));
    const scan = hygieneScan(root, [rec, md, decoded]);
    if (!scan.ok) return { ok: false, problems: [`hygiene re-scan failed closed:\n${sanitise(scan.output, { repoRoot: root })}`] };
    mkdirSync(outDir, { recursive: true });
    for (const [from, name] of [[rec, 'proof-record.json'], [md, 'PROOF.md']]) {
      copyFileSync(from, join(outDir, name));
    }
    return { ok: true, problems: [], record };
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Local mode
// ---------------------------------------------------------------------------------------------------------------

const activeWorktrees = new Map();

/**
 * Synchronously stop every command and traced process group still running, and remove every throwaway worktree (local
 * mode and the leg's pool) and trace directory still registered (signal and exit path).
 */
export function cleanupWorktrees() {
  killChildren();
  removeTraceDirs();
  for (const [base, { root, wts }] of activeWorktrees) {
    for (const wt of wts) git(root, ['worktree', 'remove', '--force', wt]);
    git(root, ['worktree', 'prune']);
    rmSync(base, { recursive: true, force: true });
  }
  activeWorktrees.clear();
}

export async function localGateRun({ root, gate, ctx, ref = 'HEAD' }) {
  // Inside the repository (proof-output/ is gitignored), not the system temp dir: pnpm keeps a separate, cold
  // store per filesystem, so a worktree on another device would fail the offline install.
  const parent = join(root, 'proof-output', 'worktrees');
  mkdirSync(parent, { recursive: true });
  const base = mkdtempSync(join(parent, 'gp-wt-'));
  const wt = join(base, 'wt');
  let added = false;
  activeWorktrees.set(base, { root, wts: [wt] });
  try {
    const add = git(root, ['worktree', 'add', '--detach', wt, ref]);
    if (add.status !== 0) throw new Error(`git worktree add failed: ${sanitise(add.err, ctx)}`);
    added = true;
    const r = await run(OFFLINE_INSTALL, wt);
    if (r.status !== 0) {
      throw new Error('offline frozen install failed in the throwaway worktree. The pnpm store must be warm: ' +
        'run one online `pnpm install --frozen-lockfile` in the main checkout first. ' +
        sanitise(r.output.slice(-600), { ...ctx, cwd: wt }));
    }
    return await runLeg({ cwd: wt, gate, ctx: { ...ctx, cwd: wt }, local: true });
  } finally {
    if (added) git(root, ['worktree', 'remove', '--force', wt]);
    git(root, ['worktree', 'prune']);
    rmSync(base, { recursive: true, force: true });
    activeWorktrees.delete(base);
  }
}
