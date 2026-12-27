// The landing record (contracts/landing-record.md, data-model "Landing record" and "Landing start", research R8,
// FR-032): `start` pins reviews/landing/start.sha once, `write` splits the branch's first-parent non-merge commits into
// phase buckets (phase N up to and including phase N+1's base, the last phase up to start.sha, SPEC-3-01) and the
// landing bucket, and copies `followed_up` from the feature's triage record (US7 s11, FR-028); `squash` records the
// squash-merge SHA and the PR's merged head after the merge-tree check (PLAN-FRESH-3-001). Every case runs the script
// with a temporary fixture repository as its working directory. Fixture paths are built from segments.
// Run: node --test tooling/speckit/test/landing-record.test.mjs
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const SCRIPT = join(root, 'tooling', 'speckit', 'bin', 'landing-record.mjs');
const temps = [];
after(() => temps.forEach((d) => rmSync(d, { recursive: true, force: true })));
const p = (...segments) => segments.join('/');

const FEATURE = p('specs', '001-a');
const LANDING_JSON = p(FEATURE, 'reviews', 'landing.json');
const START_SHA = p(FEATURE, 'reviews', 'landing', 'start.sha');
const BASE = (n) => p(FEATURE, 'reviews', `phase-${n}`, 'base.sha');

function git(cwd, ...args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', env: { ...process.env, GIT_CONFIG_NOSYSTEM: '1' } }).trim();
}

function write(d, rel, text = 'x\n') {
  mkdirSync(dirname(join(d, rel)), { recursive: true });
  writeFileSync(join(d, rel), text);
}

function commit(d, rel, text, msg) {
  write(d, rel, text);
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', msg);
  return git(d, 'rev-parse', 'HEAD');
}

function repo() {
  const d = mkdtempSync(join(tmpdir(), 'landing-'));
  temps.push(d);
  git(d, 'init', '-q', '-b', 'main');
  git(d, 'config', 'user.name', 'T');
  git(d, 'config', 'user.email', 't@example.invalid');
  git(d, 'config', 'commit.gpgsign', 'false');
  return d;
}

function parsed(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// Runs the script in the fixture; its absence is a failing assertion, never a module error.
function landing(d, ...args) {
  assert.ok(existsSync(SCRIPT), 'tooling/speckit/bin/landing-record.mjs does not exist');
  return spawnSync(process.execPath, [SCRIPT, ...args], { cwd: d, encoding: 'utf8' });
}

// Runs the script with the given environment (a planted PATH).
function landingEnv(d, env, ...args) {
  return spawnSync(process.execPath, [SCRIPT, ...args], { cwd: d, encoding: 'utf8', env: { ...process.env, ...env } });
}

// Runs the script's exported cli in a child process with the given git (null: none found in the fixed locations).
function landingWithGit(d, gitBin, ...args) {
  const code = `const { cli } = await import(${JSON.stringify(pathToFileURL(SCRIPT).href)}); cli(JSON.parse(process.argv[1]), { gitBin: JSON.parse(process.argv[2]) });`;
  return spawnSync(process.execPath, ['--input-type=module', '-e', code, JSON.stringify(args), JSON.stringify(gitBin)], { cwd: d, encoding: 'utf8' });
}

// A directory holding a planted `git` that only leaves a marker and fails; returns { dir, marker }.
function plantedGit() {
  const dir = mkdtempSync(join(tmpdir(), 'planted-git-'));
  temps.push(dir);
  const marker = join(dir, 'called');
  writeFileSync(join(dir, 'git'), `#!/bin/sh\necho "$*" >> '${marker}'\nexit 1\n`);
  chmodSync(join(dir, 'git'), 0o755);
  return { dir, marker };
}

const readRecord = (d) => parsed(readFileSync(join(d, LANDING_JSON), 'utf8'));

// The two-phase fixture of SPEC-3-01 (US7 s15): B1 and B2 are the phase bases (B2 is phase 1's last commit), S is the
// landing start after phase 2's commits, then landing commits and a merge of main (whose own commit is in no bucket).
function twoPhaseBranch() {
  const d = repo();
  commit(d, 'README.md', 'root\n', 'root');
  git(d, 'checkout', '-q', '-b', 'feat');
  write(d, p('triage', '005-a.md'), '---\ntriage: 005\ndecision: mission\nfollowed_up: [000-old/phase-2, 000-old/phase-3]\nstatus: approved\n---\n');
  write(d, p(FEATURE, 'triage.ref'), 'triage/005-a.md\n');
  const b1 = commit(d, p(FEATURE, 'spec.md'), 'spec\n', 'docs: spec');
  const p1 = [commit(d, BASE(1), `${b1}\n`, 'chore(phase-1): record base')];
  p1.push(commit(d, p('src', 'one.txt'), '1\n', 'test: phase 1 red'));
  p1.push(commit(d, p('src', 'one.txt'), '1 green\n', 'feat: phase 1'));
  const b2 = p1.at(-1);
  const p2 = [commit(d, BASE(2), `${b2}\n`, 'chore(phase-2): record base')];
  p2.push(commit(d, p('src', 'two.txt'), '2\n', 'feat: phase 2'));
  const s = p2.at(-1);
  const land = [commit(d, START_SHA, `${s}\n`, 'chore(landing): start')];
  git(d, 'checkout', '-q', 'main');
  const mainOnly = commit(d, p('src', 'main.txt'), 'm\n', 'feat: on main');
  git(d, 'checkout', '-q', 'feat');
  git(d, 'merge', '-q', '--no-ff', '-m', 'Merge main', 'main');
  const merge = git(d, 'rev-parse', 'HEAD');
  land.push(commit(d, p('src', 'fix.txt'), 'f\n', 'fix(landing): fold'));
  return { d, b1, b2, s, p1, p2, land, mainOnly, merge };
}

test('start writes reviews/landing/start.sha = HEAD once and refuses to move it', () => {
  const d = repo();
  commit(d, p(FEATURE, 'spec.md'), 'spec\n', 'docs: spec');
  const head = git(d, 'rev-parse', 'HEAD');
  const r = landing(d, 'start', FEATURE);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(readFileSync(join(d, START_SHA), 'utf8'), `${head}\n`);
  commit(d, p('src', 'x.txt'), 'x\n', 'feat: later');
  const again = landing(d, 'start', FEATURE);
  assert.equal(again.status, 1, again.stdout + again.stderr);
  assert.equal(readFileSync(join(d, START_SHA), 'utf8'), `${head}\n`, 'start.sha is written once');
});

test('the feature directory is checked: a bad or missing directory is a usage error or a refusal', () => {
  const d = repo();
  commit(d, p(FEATURE, 'spec.md'), 'spec\n', 'docs: spec');
  const bad = landing(d, 'start', p('specs', '..', 'x'));
  assert.equal(bad.status, 2, bad.stdout + bad.stderr);
  const missing = landing(d, 'start', p('specs', '009-missing'));
  assert.notEqual(missing.status, 0, missing.stdout + missing.stderr);
  assert.ok(!existsSync(join(d, p('specs', '009-missing'))));
  assert.equal(landing(d, 'bogus', FEATURE).status, 2);
});

test('write buckets the two-phase fixture: phase N up to and including the next base, the last phase up to start.sha (US7 s15)', () => {
  const f = twoPhaseBranch();
  const r = landing(f.d, 'write', FEATURE, '--pr', '42');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const rec = readRecord(f.d);
  assert.ok(rec, 'landing.json is valid JSON');
  assert.deepEqual(rec.phases['1'], { commits: f.p1, count: 3 });
  assert.ok(rec.phases['1'].commits.includes(f.b2), 'phase 1 includes B2, its last commit');
  assert.deepEqual(rec.phases['2'], { commits: f.p2, count: 2 });
  assert.ok(rec.phases['2'].commits.includes(f.s), 'the last phase includes start.sha');
  assert.deepEqual(rec.landing, { commits: f.land, count: 2 });
  const all = [...rec.phases['1'].commits, ...rec.phases['2'].commits, ...rec.landing.commits];
  assert.ok(!all.includes(f.merge), 'the merge of main is in no bucket');
  assert.ok(!all.includes(f.mainOnly), "main's commit is in no bucket");
  assert.ok(!all.includes(f.b1), 'B1 belongs to no phase');
  // Every first-parent non-merge commit after B1 is in exactly one bucket.
  const after = git(f.d, 'rev-list', '--first-parent', '--no-merges', '--reverse', `${f.b1}..HEAD`).split('\n');
  assert.deepEqual([...all].sort(), [...after].sort());
  assert.equal(new Set(all).size, all.length);
});

test('write records every field of the landing record with sorted keys and copies followed_up from the triage record (US7 s11)', () => {
  const f = twoPhaseBranch();
  const r = landing(f.d, 'write', FEATURE, '--pr', '42');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const text = readFileSync(join(f.d, LANDING_JSON), 'utf8');
  assert.ok(text.endsWith('}\n'), 'a trailing newline');
  const rec = parsed(text);
  assert.deepEqual(Object.keys(rec), ['feature', 'followed_up', 'head', 'landing', 'phases', 'pr', 'squash']);
  assert.equal(rec.feature, FEATURE);
  assert.equal(rec.pr, 42);
  assert.deepEqual(rec.followed_up, [p('000-old', 'phase-2'), p('000-old', 'phase-3')]);
  assert.equal(rec.squash, null);
  assert.equal(rec.head, null);
  assert.deepEqual(Object.keys(rec.phases), ['1', '2']);
  assert.deepEqual(Object.keys(rec.phases['1']), ['commits', 'count']);
  assert.deepEqual(parsed(r.stdout), rec, 'prints the record');
  assert.equal(text, `${JSON.stringify(rec, null, 2)}\n`);
});

test('write without a followed_up in the triage record writes an empty list', () => {
  const f = twoPhaseBranch();
  commit(f.d, p('triage', '005-a.md'), '---\ntriage: 005\ndecision: mission\nstatus: approved\n---\n', 'docs: triage');
  const r = landing(f.d, 'write', FEATURE, '--pr', '7');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.deepEqual(readRecord(f.d).followed_up, []);
});

test('write reads followed_up as triage status.sh does: surrounding quotes stripped, an empty value is no list (R1-04)', () => {
  const f = twoPhaseBranch();
  for (const [value, list] of [
    ['"[001-a/phase-1]"', ['001-a/phase-1']],
    ['"[001-a/phase-1, 002-b-c/phase-10]"', ['001-a/phase-1', '002-b-c/phase-10']],
    ['"[]"', []],
    ['', []],
  ]) {
    write(f.d, p('triage', '005-a.md'), `---\ntriage: 005\ndecision: mission\nfollowed_up: ${value}\nstatus: approved\n---\n`);
    const r = landing(f.d, 'write', FEATURE, '--pr', '42');
    assert.equal(r.status, 0, `${value}: ${r.stdout}${r.stderr}`);
    assert.deepEqual(readRecord(f.d).followed_up, list, value);
  }
});

// The producer (triage status.sh) and the consumer (landing-record write) accept exactly the same followed_up values,
// so a triage record that passes triage never stops /ocelle-land.
test('triage status.sh and landing-record write agree on every followed_up value (R1-04)', () => {
  const f = twoPhaseBranch();
  const scripts = p('tooling', 'speckit', 'extensions', 'triage', 'scripts');
  mkdirSync(join(f.d, scripts), { recursive: true });
  for (const name of ['status.sh', 'common.sh']) cpSync(join(root, scripts, name), join(f.d, scripts, name));
  for (const value of [
    '[001-a/phase-1]', '"[001-a/phase-1]"', '[]', '"[]"', '', '""', '[001-a/phase-1, 002-b/phase-2]',
    '001-a/phase-1', '"001-a/phase-1"', '[001-a/phase-x]', '[specs/001-a/phase-1]', '[001-a/phase-1,,]', '"[001-a]"',
  ]) {
    write(f.d, p('triage', '005-a.md'), `---\ntriage: 005\ndecision: none\nclass: -\nareas: []\nfollowed_up: ${value}\nstatus: approved\nspec_prompt: "-"\n---\n`);
    const st = spawnSync('bash', [join(f.d, scripts, 'status.sh')], { cwd: f.d, encoding: 'utf8' });
    const out = parsed(st.stdout);
    const w = landing(f.d, 'write', FEATURE, '--pr', '42');
    assert.equal(w.status === 0, out?.ok === true, `${value}: status ${st.stdout} / write ${w.status} ${w.stderr}`);
    if (w.status === 0) assert.deepEqual(readRecord(f.d).followed_up, out.followed_up, value);
  }
});

test('write refuses missing or inconsistent records and writes nothing', () => {
  const noStart = twoPhaseBranch();
  git(noStart.d, 'rm', '-q', START_SHA);
  git(noStart.d, 'commit', '-q', '-m', 'drop start');
  assert.equal(landing(noStart.d, 'write', FEATURE, '--pr', '1').status, 1, 'start.sha missing');
  assert.ok(!existsSync(join(noStart.d, LANDING_JSON)));

  const notAncestor = twoPhaseBranch();
  git(notAncestor.d, 'checkout', '-q', '-b', 'side', notAncestor.b1);
  const side = commit(notAncestor.d, p('src', 'side.txt'), 's\n', 'feat: side');
  git(notAncestor.d, 'checkout', '-q', 'feat');
  commit(notAncestor.d, START_SHA, `${side}\n`, 'chore: bad start');
  assert.equal(landing(notAncestor.d, 'write', FEATURE, '--pr', '1').status, 1, 'start.sha not an ancestor of HEAD');
  assert.ok(!existsSync(join(notAncestor.d, LANDING_JSON)));

  const noBase = twoPhaseBranch();
  write(noBase.d, p(FEATURE, 'reviews', 'phase-3', 'route.json'), '{}\n');
  git(noBase.d, 'add', '-A');
  git(noBase.d, 'commit', '-q', '-m', 'phase 3 without base');
  assert.equal(landing(noBase.d, 'write', FEATURE, '--pr', '1').status, 1, 'a phase without base.sha');

  const order = twoPhaseBranch();
  write(order.d, BASE(1), `${order.b2}\n`);
  write(order.d, BASE(2), `${order.b1}\n`);
  git(order.d, 'add', '-A');
  git(order.d, 'commit', '-q', '-m', 'swap bases');
  assert.equal(landing(order.d, 'write', FEATURE, '--pr', '1').status, 1, 'bases not in first-parent order');
  assert.ok(!existsSync(join(order.d, LANDING_JSON)));

  const usage = twoPhaseBranch();
  assert.equal(landing(usage.d, 'write', FEATURE).status, 2, 'missing --pr');
  assert.equal(landing(usage.d, 'write', FEATURE, '--pr', 'x1').status, 2, 'a PR that is not a number');
});

// A branch with a landing record, squash-merged onto main as GitHub does. When `advance` is set, main gets a commit
// after the branch's last merge of main and before the squash, so the squash tree differs from the head's tree.
function squashed({ advance = false } = {}) {
  const d = repo();
  commit(d, 'README.md', 'root\n', 'root');
  git(d, 'checkout', '-q', '-b', 'feat');
  commit(d, p('src', 'a.txt'), 'a\n', 'feat: a');
  const empty = { feature: FEATURE, followed_up: [], head: null, landing: { commits: [], count: 0 }, phases: {}, pr: 9, squash: null };
  const head = commit(d, LANDING_JSON, `${JSON.stringify(empty, null, 2)}\n`, 'docs(landing): record');
  git(d, 'checkout', '-q', 'main');
  if (advance) commit(d, p('src', 'other.txt'), 'o\n', 'feat: another feature landed');
  git(d, 'merge', '-q', '--squash', 'feat');
  git(d, 'commit', '-q', '-m', 'feat: squash of the PR');
  const sha = git(d, 'rev-parse', 'HEAD');
  git(d, 'update-ref', 'refs/remotes/origin/main', sha);
  git(d, 'checkout', '-q', '-b', 'squash-record');
  return { d, sha, head };
}

test('squash records the squash SHA and the merged head when the squash tree equals the head tree', () => {
  const s = squashed();
  assert.equal(git(s.d, 'rev-parse', `${s.sha}^{tree}`), git(s.d, 'rev-parse', `${s.head}^{tree}`));
  const r = landing(s.d, 'squash', FEATURE, s.sha, s.head);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const rec = readRecord(s.d);
  assert.equal(rec.squash, s.sha);
  assert.equal(rec.head, s.head);
  assert.equal(rec.pr, 9, 'the other fields are kept');
  assert.deepEqual(Object.keys(rec), ['feature', 'followed_up', 'head', 'landing', 'phases', 'pr', 'squash']);
});

test('squash records both SHAs when main advanced between the last merge of main and the squash (PLAN-FRESH-3-001)', () => {
  const s = squashed({ advance: true });
  assert.notEqual(git(s.d, 'rev-parse', `${s.sha}^{tree}`), git(s.d, 'rev-parse', `${s.head}^{tree}`), 'fixture: trees differ');
  const r = landing(s.d, 'squash', FEATURE, s.sha, s.head);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(readRecord(s.d).squash, s.sha);
  assert.equal(readRecord(s.d).head, s.head);
});

test('squash refuses a SHA not on origin/main or with two parents and records neither SHA', () => {
  const off = squashed();
  const r = landing(off.d, 'squash', FEATURE, off.head, off.head);
  assert.equal(r.status, 1, `a SHA not on origin/main: ${r.stdout}${r.stderr}`);
  assert.equal(readRecord(off.d).squash, null);
  assert.equal(readRecord(off.d).head, null);

  const merged = squashed();
  git(merged.d, 'checkout', '-q', 'main');
  git(merged.d, 'checkout', '-q', '-b', 'topic');
  commit(merged.d, p('src', 't.txt'), 't\n', 'feat: topic');
  git(merged.d, 'checkout', '-q', 'main');
  git(merged.d, 'merge', '-q', '--no-ff', '-m', 'Merge topic', 'topic');
  const mergeSha = git(merged.d, 'rev-parse', 'HEAD');
  git(merged.d, 'update-ref', 'refs/remotes/origin/main', mergeSha);
  git(merged.d, 'checkout', '-q', 'squash-record');
  const m = landing(merged.d, 'squash', FEATURE, mergeSha, merged.head);
  assert.equal(m.status, 1, `a merge commit: ${m.stdout}${m.stderr}`);
  assert.equal(readRecord(merged.d).squash, null);

  const short = squashed();
  assert.equal(landing(short.d, 'squash', FEATURE, short.sha.slice(0, 12), short.head).status, 1, 'an abbreviated SHA');
  assert.equal(landing(short.d, 'squash', FEATURE, 'f'.repeat(40), short.head).status, 1, 'not a commit');
  assert.equal(readRecord(short.d).squash, null);
});

test('squash refuses a head that is malformed, not a commit, conflicting or unrelated, and records neither SHA', () => {
  const s = squashed();
  for (const head of ['abc', s.head.slice(0, 10), s.head.toUpperCase(), 'e'.repeat(40)]) {
    const r = landing(s.d, 'squash', FEATURE, s.sha, head);
    assert.equal(r.status, 1, `head ${head}: ${r.stdout}${r.stderr}`);
  }
  // Another tree: a head that adds a file the squash does not hold.
  git(s.d, 'checkout', '-q', '-b', 'unrelated', `${s.sha}^`);
  const other = commit(s.d, p('src', 'unrelated.txt'), 'u\n', 'feat: unrelated');
  git(s.d, 'checkout', '-q', 'squash-record');
  const u = landing(s.d, 'squash', FEATURE, s.sha, other);
  assert.equal(u.status, 1, `unrelated head: ${u.stdout}${u.stderr}`);
  const rec = readRecord(s.d);
  assert.equal(rec.squash, null);
  assert.equal(rec.head, null);

  // A conflict: main of merge time and the head both add the same file with different text.
  const a = squashed({ advance: true });
  git(a.d, 'checkout', '-q', '-b', 'conflict', `${a.sha}^^`);
  const conflict = commit(a.d, p('src', 'other.txt'), 'different\n', 'feat: conflict');
  git(a.d, 'checkout', '-q', 'squash-record');
  const merged = spawnSync('git', ['merge-tree', '--write-tree', `${a.sha}^`, conflict], { cwd: a.d, encoding: 'utf8' });
  assert.equal(merged.status, 1, 'fixture: merge-tree reports a conflict');
  const c = landing(a.d, 'squash', FEATURE, a.sha, conflict);
  assert.equal(c.status, 1, `conflicting head: ${c.stdout}${c.stderr}`);
  assert.equal(readRecord(a.d).squash, null);
  assert.equal(readRecord(a.d).head, null);
});

test('squash refuses to replace a recorded squash or head with another SHA', () => {
  const s = squashed();
  assert.equal(landing(s.d, 'squash', FEATURE, s.sha, s.head).status, 0);
  git(s.d, 'commit', '-q', '-am', 'docs(landing): record the squash');
  git(s.d, 'checkout', '-q', 'main');
  commit(s.d, p('src', 'later.txt'), 'l\n', 'feat: later');
  const later = git(s.d, 'rev-parse', 'HEAD');
  git(s.d, 'update-ref', 'refs/remotes/origin/main', later);
  git(s.d, 'checkout', '-q', 'squash-record');
  const r = landing(s.d, 'squash', FEATURE, later, s.head);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.equal(readRecord(s.d).squash, s.sha);
});

test('squash without a landing record is refused', () => {
  const s = squashed();
  rmSync(join(s.d, LANDING_JSON));
  const r = landing(s.d, 'squash', FEATURE, s.sha, s.head);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.ok(!existsSync(join(s.d, LANDING_JSON)));
});

test('every git the script runs comes from a fixed system location, never a git planted earlier on PATH (SonarCloud S4036, round 3 OP-02)', () => {
  const planted = plantedGit();
  const env = { PATH: `${planted.dir}${delimiter}${process.env.PATH}` };
  const d = repo();
  commit(d, p(FEATURE, 'spec.md'), 'spec\n', 'docs: spec');
  const head = git(d, 'rev-parse', 'HEAD');
  const started = landingEnv(d, env, 'start', FEATURE);
  assert.equal(started.status, 0, started.stdout + started.stderr);
  assert.equal(readFileSync(join(d, START_SHA), 'utf8'), `${head}\n`);

  const b = twoPhaseBranch();
  const written = landingEnv(b.d, env, 'write', FEATURE, '--pr', '7');
  assert.equal(written.status, 0, written.stdout + written.stderr);
  assert.deepEqual(readRecord(b.d).phases['1'].commits, b.p1);

  const s = squashed();
  const sq = landingEnv(s.d, env, 'squash', FEATURE, s.sha, s.head);
  assert.equal(sq.status, 0, sq.stdout + sq.stderr);
  assert.equal(readRecord(s.d).squash, s.sha);
  assert.ok(!existsSync(planted.marker), `the planted git ran: ${existsSync(planted.marker) ? readFileSync(planted.marker, 'utf8') : ''}`);
});

test('without a git in the fixed system locations the script refuses cleanly and writes nothing (round 3 OP-02)', () => {
  const d = repo();
  commit(d, p(FEATURE, 'spec.md'), 'spec\n', 'docs: spec');
  const r = landingWithGit(d, null, 'start', FEATURE);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.equal(r.stdout, '');
  assert.equal(r.stderr, 'landing-record: git not found in /usr/bin, /usr/local/bin, /opt/homebrew/bin, /bin\n');
  assert.ok(!existsSync(join(d, START_SHA)));
});
