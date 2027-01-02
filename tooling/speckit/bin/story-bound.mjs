#!/usr/bin/env node
// The wall-clock bound on one browser tool run (specs/032 plan D12, spec FR-019, contracts/exit-mapping.md the
// `timeout` and interrupted rows). story-test.sh runs each browser tool as
//   node story-bound.mjs --seconds <N> [--grace-ms <ms>] --status <file> -- <command> [args...]
// The command is spawned detached, so it leads a new process group, with stdin, stdout and stderr passed through.
//   - The command exits first: status {"timed_out": false, "code": <c>, "signal": <s>}, and the helper exits with the
//     command's code (128 plus the signal number when a signal ended it).
//   - The bound is reached: the process tree is ended (below), status {"timed_out": true, "seconds": <N>,
//     "survivors": <k>}, exit 2.
//   - The helper receives SIGINT, SIGTERM or SIGHUP first (an interrupted runner forwards its signal here; terminal
//     Ctrl-C reaches it through the foreground group): the tree is ended the same way, status {"timed_out": false,
//     "interrupted": "<signal>", "survivors": <k>}, exit 128 plus the signal number (130, 143, 129). A further signal
//     during the sequence does not restart it. SIGKILL of the helper cannot be caught and is not covered.
// Ending the tree: a snapshot of the group leader and every descendant, found by walking parent ids in
// `ps -A -o pid=,ppid=,stat=` (so a browser that Playwright starts in its own process group is included); SIGTERM to
// the group and to each pid; up to the grace period (default 5000 ms) for them to exit; then a fresh walk from the
// snapshot and SIGKILL to the group and to every pid still alive; survivors are those still alive (zombies count as
// gone) 1 s later. The runner reads the status file, never this exit code. Bad arguments: a usage line on stderr,
// exit 2, nothing run and no status written. No dependencies.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, realpathSync, writeFileSync } from 'node:fs';
import { constants } from 'node:os';
import { fileURLToPath } from 'node:url';

export const DEFAULT_GRACE_MS = 5000;
const USAGE = 'usage: story-bound.mjs --seconds <N> [--grace-ms <ms>] --status <file> -- <command> [args...]';
const SIGNALS = ['SIGINT', 'SIGTERM', 'SIGHUP'];
// ps comes from fixed system locations, never from PATH (the 001 fixed-paths precedent, as route-implementer resolves
// git): a ps earlier on PATH cannot hide part of the tree from the walk.
export const PS_LOCATIONS = ['/bin/ps', '/usr/bin/ps', '/usr/local/bin/ps', '/opt/homebrew/bin/ps'];
const PS = PS_LOCATIONS.find((p) => existsSync(p)) ?? null;

/**
 * The helper's arguments.
 * @param {string[]} argv
 * @returns {{ok: true, seconds: number, graceMs: number, status: string, command: string[]} | {ok: false, error: string}}
 */
export function parseArgs(argv) {
  const sep = argv.indexOf('--');
  if (sep < 0) return { ok: false, error: 'no -- before the command' };
  const command = argv.slice(sep + 1);
  if (!command.length) return { ok: false, error: 'no command after --' };
  const opts = { seconds: null, graceMs: DEFAULT_GRACE_MS, status: null };
  const head = argv.slice(0, sep);
  for (let i = 0; i < head.length; i += 2) {
    const [k, v] = [head[i], head[i + 1]];
    if (v === undefined) return { ok: false, error: `option ${k} has no value` };
    if (k === '--seconds') {
      if (!/^[1-9][0-9]*$/.test(v)) return { ok: false, error: `--seconds must be a whole number of seconds above 0 (got '${v}')` };
      opts.seconds = Number(v);
    } else if (k === '--grace-ms') {
      if (!/^(0|[1-9][0-9]*)$/.test(v)) return { ok: false, error: `--grace-ms must be a whole number of milliseconds (got '${v}')` };
      opts.graceMs = Number(v);
    } else if (k === '--status') {
      opts.status = v;
    } else {
      return { ok: false, error: `unknown option ${k}` };
    }
  }
  if (opts.seconds === null) return { ok: false, error: '--seconds is missing' };
  if (!opts.status) return { ok: false, error: '--status is missing' };
  return { ok: true, ...opts, command };
}

/**
 * The roots and every process below them, by parent id.
 * @param {{pid: number, ppid: number}[]} table
 * @param {number[]} roots
 * @returns {Set<number>}
 */
export function descendants(table, roots) {
  const children = new Map();
  for (const { pid, ppid } of table) {
    if (!children.has(ppid)) children.set(ppid, []);
    children.get(ppid).push(pid);
  }
  const seen = new Set(roots);
  const queue = [...roots];
  while (queue.length) {
    for (const c of children.get(queue.shift()) ?? []) {
      if (!seen.has(c)) {
        seen.add(c);
        queue.push(c);
      }
    }
  }
  return seen;
}

// The process table: [{pid, ppid, zombie}], or [] when ps is not found or cannot run.
function processTable() {
  if (!PS) return [];
  const r = spawnSync(PS, ['-A', '-o', 'pid=,ppid=,stat='], { encoding: 'utf8' });
  const rows = [];
  for (const line of String(r.stdout ?? '').split('\n')) {
    const m = /^\s*(\d+)\s+(\d+)\s+(\S+)/.exec(line);
    if (m) rows.push({ pid: Number(m[1]), ppid: Number(m[2]), zombie: m[3].startsWith('Z') });
  }
  return rows;
}
const live = (table) => new Set(table.filter((p) => !p.zombie).map((p) => p.pid));
const send = (target, sig) => {
  try {
    process.kill(target, sig);
  } catch {
    // gone already, or not ours
  }
};
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

// Ends the tree led by `leader` and returns the number of its processes still alive afterwards.
async function endTree(leader, graceMs) {
  if (!Number.isInteger(leader)) return 0;
  const snapshot = descendants(processTable(), [leader]);
  snapshot.delete(process.pid);
  send(-leader, 'SIGTERM');
  for (const pid of snapshot) send(pid, 'SIGTERM');
  const deadline = Date.now() + graceMs;
  while (Date.now() < deadline) {
    const now = live(processTable());
    if (![...snapshot].some((p) => now.has(p))) break;
    await sleep(100);
  }
  const table = processTable();
  const now = live(table);
  const targets = [...descendants(table, [...snapshot].filter((p) => now.has(p)))].filter((p) => p !== process.pid);
  send(-leader, 'SIGKILL');
  for (const pid of targets) send(pid, 'SIGKILL');
  await sleep(1000);
  const after = live(processTable());
  return new Set([...snapshot, ...targets].filter((p) => after.has(p))).size;
}

function main(argv) {
  const opts = parseArgs(argv);
  if (!opts.ok) {
    process.stderr.write(`${USAGE}\nstory-bound: ${opts.error}\n`);
    process.exitCode = 2;
    return;
  }
  const writeStatus = (s) => {
    try {
      writeFileSync(opts.status, `${JSON.stringify(s)}\n`);
    } catch (e) {
      process.stderr.write(`story-bound: the status file could not be written: ${e.message}\n`);
    }
  };
  let ending = false;
  let child;
  try {
    child = spawn(opts.command[0], opts.command.slice(1), { stdio: 'inherit', detached: true });
  } catch (e) {
    process.stderr.write(`story-bound: could not start ${opts.command[0]}: ${e.message}\n`);
    writeStatus({ timed_out: false, code: 127, signal: null });
    process.exit(127);
  }
  const fail = (e) => {
    process.stderr.write(`story-bound: ending the process tree failed: ${e?.message ?? e}\n`);
    process.exit(2);
  };
  const finish = async (why, sig) => {
    if (ending) return;
    ending = true;
    clearTimeout(timer);
    const survivors = await endTree(child.pid, opts.graceMs);
    if (why === 'timeout') {
      writeStatus({ timed_out: true, seconds: opts.seconds, survivors });
      process.exit(2);
    }
    writeStatus({ timed_out: false, interrupted: sig, survivors });
    process.exit(128 + constants.signals[sig]);
  };
  // Installed before anything can time out, and kept during the sequence, so a further signal neither restarts it
  // nor ends the helper before it has written its status.
  for (const sig of SIGNALS) process.on(sig, () => { finish('interrupted', sig).catch(fail); });
  const timer = setTimeout(() => { finish('timeout').catch(fail); }, opts.seconds * 1000);
  child.on('error', (e) => {
    if (ending) return;
    ending = true;
    clearTimeout(timer);
    process.stderr.write(`story-bound: could not start ${opts.command[0]}: ${e.message}\n`);
    writeStatus({ timed_out: false, code: 127, signal: null });
    process.exit(127);
  });
  child.on('exit', (code, signal) => {
    if (ending) return;
    ending = true;
    clearTimeout(timer);
    writeStatus({ timed_out: false, code, signal });
    process.exit(signal ? 128 + (constants.signals[signal] ?? 0) : code ?? 2);
  });
}

const invoked = () => {
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
};
if (process.argv[1] && invoked()) main(process.argv.slice(2));
