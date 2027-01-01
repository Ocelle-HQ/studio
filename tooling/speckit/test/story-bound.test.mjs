// The wall-clock bound on a browser tool run (specs/032 plan D12, spec FR-019, contracts/exit-mapping.md the
// `timeout` and interrupted rows; T017a): tooling/speckit/bin/story-bound.mjs on stub processes, no browser. A command
// that ends under the bound keeps its exit code and output; a command that hangs, with a child that ignores SIGTERM
// and a grandchild in its own process group (as Playwright starts a browser), is ended at the bound with nothing left
// running; SIGTERM to the helper itself ends the same tree (execution receipt 3, ARCH-008); bad arguments exit 2.
// Run: node --test tooling/speckit/test/story-bound.test.mjs
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { storyEnv } from './lib/story-env.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const MODULE = join(root, 'tooling/speckit/bin/story-bound.mjs');
const temps = [];
const PIDS = ['leader', 'child', 'grandchild'];
// Every stub process a case started is killed here, so a failing case (the red run: no helper yet) leaves nothing.
after(() => {
  for (const d of temps) {
    for (const name of PIDS) {
      const pid = readPid(d, name);
      if (pid) {
        try {
          process.kill(pid, 'SIGKILL');
        } catch {
          // gone already
        }
      }
    }
    rmSync(d, { recursive: true, force: true });
  }
});
const temp = (prefix) => {
  const d = mkdtempSync(join(tmpdir(), prefix));
  temps.push(d);
  return d;
};

// The module is loaded once and guarded (T006a): while it is absent every case fails on its assertion naming the
// missing export, and no module-loading error text reaches this file's output.
const mod = existsSync(MODULE) ? await import(pathToFileURL(MODULE).href).catch(() => ({})) : {};
const need = (name) => {
  assert.equal(typeof mod[name], 'function', `tooling/speckit/bin/story-bound.mjs exports no ${name}()`);
  return mod[name];
};

function readPid(d, name) {
  const f = join(d, `${name}.pid`);
  if (!existsSync(f)) return null;
  const n = Number(readFileSync(f, 'utf8').trim());
  return Number.isInteger(n) && n > 0 ? n : null;
}
// A process counts as running unless ps no longer lists it or lists it as a zombie (its parent has not reaped it).
function running(pid) {
  const r = spawnSync('ps', ['-o', 'stat=', '-p', String(pid)], { encoding: 'utf8', env: storyEnv() });
  const st = String(r.stdout ?? '').trim();
  return st !== '' && !st.startsWith('Z');
}
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

// The hanging tree: leader.sh (the command) starts child.sh, which ignores SIGTERM and starts a grandchild in its own
// process group (job control on), then waits; each writes its pid.
function hangingTree() {
  const d = temp('story-bound-');
  writeFileSync(join(d, 'leader.sh'), `echo "$$" > "${d}/leader.pid"\nbash "${d}/child.sh" &\nwait\n`);
  writeFileSync(join(d, 'child.sh'), `trap '' TERM\necho "$$" > "${d}/child.pid"\nset -m\nsleep 600 &\necho "$!" > "${d}/grandchild.pid"\nwait\n`);
  return d;
}
const status = (d) => {
  const f = join(d, 'status.json');
  return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null;
};
const helper = (args, opts = {}) => spawnSync(process.execPath, [MODULE, ...args], { encoding: 'utf8', env: storyEnv(), timeout: 60_000, ...opts });

test('story-bound: a command that ends under the bound keeps its exit code and output, status timed_out false', () => {
  need('parseArgs');
  const d = temp('story-bound-');
  const r = helper(['--seconds', '30', '--grace-ms', '5000', '--status', join(d, 'status.json'), '--', 'bash', '-c', 'echo to-out; echo to-err >&2; exit 3']);
  assert.equal(r.status, 3, r.stderr);
  assert.match(r.stdout, /^to-out$/m);
  assert.match(r.stderr, /^to-err$/m);
  assert.deepEqual(status(d), { timed_out: false, code: 3, signal: null });
});

test('story-bound: a hanging tree is ended at --seconds 1: the child ignoring SIGTERM and the grandchild in its own group are gone, status timed_out true, survivors 0', () => {
  need('parseArgs');
  const d = hangingTree();
  const t0 = Date.now();
  const r = helper(['--seconds', '1', '--grace-ms', '5000', '--status', join(d, 'status.json'), '--', 'bash', join(d, 'leader.sh')]);
  const took = Date.now() - t0;
  assert.equal(r.status, 2, r.stderr);
  assert.deepEqual(status(d), { timed_out: true, seconds: 1, survivors: 0 });
  for (const name of PIDS) {
    const pid = readPid(d, name);
    assert.ok(pid, `the ${name} wrote no pid`);
    assert.equal(running(pid), false, `the ${name} (${pid}) is still running`);
  }
  assert.ok(took >= 1000, `ended after ${took} ms, before the bound`);
  assert.ok(took < 1000 + 5000 + 10_000, `ended after ${took} ms, not within bound + grace + margin`);
});

test('story-bound: SIGTERM to the helper itself under a long bound ends the whole tree, exit 143, status interrupted SIGTERM, survivors 0', async () => {
  need('parseArgs');
  const d = hangingTree();
  const child = spawn(process.execPath, [MODULE, '--seconds', '600', '--grace-ms', '5000', '--status', join(d, 'status.json'), '--', 'bash', join(d, 'leader.sh')], { env: storyEnv(), stdio: 'ignore' });
  const closed = new Promise((done) => child.on('close', (code, signal) => done({ code, signal })));
  const t0 = Date.now();
  while (PIDS.some((name) => !readPid(d, name)) && Date.now() - t0 < 15_000) await sleep(50);
  child.kill('SIGTERM');
  const killer = setTimeout(() => child.kill('SIGKILL'), 30_000);
  const { code, signal } = await closed;
  clearTimeout(killer);
  assert.deepEqual({ code, signal }, { code: 143, signal: null });
  assert.deepEqual(status(d), { timed_out: false, interrupted: 'SIGTERM', survivors: 0 });
  for (const name of PIDS) {
    const pid = readPid(d, name);
    assert.ok(pid, `the ${name} wrote no pid`);
    assert.equal(running(pid), false, `the ${name} (${pid}) is still running`);
  }
});

for (const [name, args] of [
  ['no arguments', []],
  ['no command after --', ['--seconds', '1', '--status', 'S']],
  ['no --status', ['--seconds', '1', '--', 'true']],
  ['no --seconds', ['--status', 'S', '--', 'true']],
  ['--seconds abc', ['--seconds', 'abc', '--status', 'S', '--', 'true']],
  ['--seconds 0', ['--seconds', '0', '--status', 'S', '--', 'true']],
  ['--grace-ms -1', ['--seconds', '1', '--grace-ms', '-1', '--status', 'S', '--', 'true']],
  ['an unknown option', ['--seconds', '1', '--status', 'S', '--colour', 'x', '--', 'true']],
]) {
  test(`story-bound: ${name} exits 2 with a usage line, runs nothing and writes no status`, () => {
    need('parseArgs');
    const d = temp('story-bound-');
    const marker = join(d, 'ran');
    const real = args.map((a) => (a === 'S' ? join(d, 'status.json') : a === 'true' ? 'touch' : a));
    if (real.includes('touch')) real.push(marker);
    const r = helper(real);
    assert.equal(r.status, 2, r.stderr);
    assert.match(r.stderr, /usage: story-bound\.mjs/);
    assert.equal(existsSync(marker), false, 'the command ran');
    assert.equal(status(d), null, 'a status was written');
  });
}

test('story-bound: parseArgs reads the bound, grace period, status file and command', () => {
  const parseArgs = need('parseArgs');
  assert.deepEqual(parseArgs(['--seconds', '300', '--grace-ms', '5000', '--status', 's.json', '--', 'vitest', 'run', '--project', 'unit']), {
    ok: true, seconds: 300, graceMs: 5000, status: 's.json', command: ['vitest', 'run', '--project', 'unit'],
  });
  assert.equal(parseArgs(['--seconds', '1', '--status', 's.json', '--', 'x']).graceMs, 5000, 'the default grace period is 5000 ms');
  assert.equal(parseArgs(['--seconds', '1.5', '--status', 's.json', '--', 'x']).ok, false);
});

test('story-bound: descendants() walks parent ids from the roots, so a process in another group under a member is included', () => {
  const descendants = need('descendants');
  const table = [
    { pid: 10, ppid: 1 }, { pid: 11, ppid: 10 }, { pid: 12, ppid: 11 }, { pid: 13, ppid: 12 },
    { pid: 20, ppid: 1 }, { pid: 21, ppid: 20 },
  ];
  assert.deepEqual([...descendants(table, [10])].sort((a, b) => a - b), [10, 11, 12, 13]);
  assert.deepEqual([...descendants(table, [12, 20])].sort((a, b) => a - b), [12, 13, 20, 21]);
});

// --- Operator round 3 at landing, OP-02 (SonarCloud javascript:S4036): the helper's ps comes from fixed system
// locations, never from PATH, as route-implementer resolves git (the 001 fixed-paths precedent). A ps first on PATH
// that lists no process would hide the grandchild in its own group from the tree walk, so it would survive.
test('story-bound OP-02: a ps first on PATH that lists nothing does not hide the tree: the grandchild in its own group is still ended, survivors 0', () => {
  need('parseArgs');
  const d = hangingTree();
  const bin = join(d, 'bin');
  mkdirSync(bin);
  const which = (name) => spawnSync('bash', ['-c', `command -v ${name}`], { encoding: 'utf8', env: storyEnv() }).stdout.trim();
  const bash = which('bash');
  for (const name of ['bash', 'sleep']) symlinkSync(which(name), join(bin, name));
  writeFileSync(join(bin, 'ps'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });
  const r = helper(['--seconds', '1', '--grace-ms', '2000', '--status', join(d, 'status.json'), '--', bash, join(d, 'leader.sh')], { env: storyEnv({ PATH: bin }), stdio: 'ignore' });
  // stdio ignored: a surviving grandchild would hold a captured pipe open until spawnSync's own timeout.
  assert.equal(r.status, 2);
  assert.deepEqual(status(d), { timed_out: true, seconds: 1, survivors: 0 });
  for (const name of PIDS) {
    const pid = readPid(d, name);
    assert.ok(pid, `the ${name} wrote no pid`);
    assert.equal(running(pid), false, `the ${name} (${pid}) is still running`);
  }
  const locations = mod.PS_LOCATIONS;
  assert.ok(Array.isArray(locations) && locations.length > 0, 'story-bound.mjs exports no PS_LOCATIONS list');
  for (const p of locations) assert.ok(p.startsWith('/'), `PS_LOCATIONS entry ${p} is not an absolute path`);
});
