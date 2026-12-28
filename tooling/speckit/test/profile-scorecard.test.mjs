// The profile scorecard (contracts/scorecard-cli.md, data-model "Phase measurement", "Remote-signal snapshot" and
// "Review round addition", FR-016..FR-021, FR-029, FR-030, US7 s1-s18). Every case runs the script with a temporary
// squash-merged fixture repository as its working directory: each fixture feature is one single-parent commit on main,
// its phase commits (fixed fake SHAs) are reachable from nothing, and its facts come only from committed records.
// The script never runs against this repository's records (FR-024, FR-030). Refresh runs with a stub `gh` passed to the exported cli
// (the script never runs a gh found on PATH). Every run of the script has a tripwire git and gh first on PATH, and the
// fixtures run git from a fixed location: no case reaches a real git or gh through PATH.
// Fixture paths are built from segments.
// Run: node --test tooling/speckit/test/profile-scorecard.test.mjs
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { GIT_LOCATIONS } from '../bin/route-implementer.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const SCRIPT = join(root, 'tooling', 'speckit', 'bin', 'profile-scorecard.mjs');
const temps = [];
after(() => temps.forEach((d) => rmSync(d, { recursive: true, force: true })));
const p = (...segments) => segments.join('/');
const tmp = (prefix) => {
  const d = mkdtempSync(join(tmpdir(), prefix));
  temps.push(d);
  return d;
};

const IVAN = 'implementer-ivan';
const RANDY = 'rust-randy';
const SLUG = 'example-org/example-repo';
const F1 = p('specs', '001-a');
const F2 = p('specs', '002-b');
const F3 = p('ops', '003-c');
const F4 = p('specs', '004-d');
const SCORECARD = p('docs', 'governance', 'profile-scorecard.md');
const SNAPSHOT = p('docs', 'governance', 'remote-signals.json');
const CATEGORIES = ['test-quality', 'red-first', 'contract-fidelity', 'boundary-io', 'security', 'a11y', 'visual', 'docs-hygiene', 'scope', 'other'];

// Fixed fake SHAs: recorded phase commits, landing commits, merged heads and pre-fold SHAs. None is a commit here.
const fake = (name) => createHash('sha256').update(name).digest('hex').slice(0, 40);
const A = Object.fromEntries(['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'L1', 'H1', 'P1', 'P2', 'C1', 'D1', 'X1', 'X2', 'X3'].map((k) => [k, fake(k)]));

// This repository's scorecard and snapshot: content, or null when absent. Read when the file loads and compared at
// the end, so a fixture run that wrote here is caught whether or not the files exist on this branch.
const repositoryFiles = () => Object.fromEntries([SCORECARD, SNAPSHOT].map((rel) => [rel, existsSync(join(root, rel)) ? readFileSync(join(root, rel), 'utf8') : null]));
const AT_LOAD = repositoryFiles();

// The git of the fixtures and of the tripwire: the first fixed location that exists, never one found on PATH.
const REAL_GIT = GIT_LOCATIONS.find((loc) => existsSync(loc));

// The tripwire: a git and a gh first on PATH for every run of the script. Each logs its argv; the git then runs the
// fixed-location git, so a stray call changes no output, and the gh fails. The last case asserts the log is empty.
const TRIPWIRE = tmp('tripwire-');
const TRIPWIRE_LOG = join(TRIPWIRE, 'calls.txt');
for (const [name, tail] of [['git', `exec '${REAL_GIT}' "$@"`], ['gh', 'exit 1']]) {
  writeFileSync(join(TRIPWIRE, name), `#!/bin/sh\nprintf '%s\\n' "${name} $*" >> '${TRIPWIRE_LOG}'\n${tail}\n`);
  chmodSync(join(TRIPWIRE, name), 0o755);
}
const TRIPWIRE_PATH = `${TRIPWIRE}${delimiter}${process.env.PATH}`;
const tripwireCalls = () => (existsSync(TRIPWIRE_LOG) ? readFileSync(TRIPWIRE_LOG, 'utf8').split('\n').filter(Boolean) : []);

function git(cwd, ...args) {
  return execFileSync(REAL_GIT, args, { cwd, encoding: 'utf8', env: { ...process.env, GIT_CONFIG_NOSYSTEM: '1' } }).trim();
}

function write(d, rel, text) {
  mkdirSync(dirname(join(d, rel)), { recursive: true });
  writeFileSync(join(d, rel), text);
}

function commitAll(d, msg) {
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '--allow-empty', '-m', msg);
  return git(d, 'rev-parse', 'HEAD');
}

function parsed(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

const json = (v) => `${JSON.stringify(v, null, 2)}\n`;
const route = (profile, n) => json({ paths: ['x'], phase: String(n), profile, profile_section: null, rule: 'unmatched' });

function round({ phase, k, verdict, tdd, lenses, table }) {
  return `---\nphase: ${phase}\nround: ${k}\nreviewer: reviewer-renata\nverdict: ${verdict}\nbase: ${'b'.repeat(40)}\nhead: ${'c'.repeat(40)}\ntdd_check: ${tdd}\nlenses: [${lenses.join(', ')}]\n---\n\n# Phase ${phase} review, round ${k}\n\n## Findings\n\n${table}\n\n## Contract fidelity\n\nFine.\n`;
}
const NEW_HEAD = '| ID | Severity | Category | Lens | Where | Finding | Required change |\n|----|----------|----------|------|-------|---------|-----------------|';
const OLD_HEAD = '| ID | Severity | Where | Finding | Required change |\n|----|----------|-------|---------|-----------------|';

const landingRecord = ({ feature, pr, phases, landing, followed = [], squash = null, head = null }) =>
  json({ feature, followed_up: followed, head, landing: { commits: landing, count: landing.length }, phases: Object.fromEntries(Object.entries(phases).map(([n, c]) => [n, { commits: c, count: c.length }])), pr, squash });

const F1_PHASES = { 1: [A.A1, A.A2], 2: [A.A3], 3: [A.A4, A.A5, A.A6] };

// The squash-merged fixture: root config, one squash commit per feature, the squash record of 001-a (squash SHA and
// merged head H1), reverts on main, and the committed remote-signal snapshot.
function fixture({ minSample = 5, snapshot = true } = {}) {
  const d = tmp('scorecard-');
  git(d, 'init', '-q', '-b', 'main');
  git(d, 'config', 'user.name', 'T');
  git(d, 'config', 'user.email', 't@example.invalid');
  git(d, 'config', 'commit.gpgsign', 'false');
  write(d, p('tooling', 'speckit', 'governance', 'classes.json'), json({ classes: {}, finding_categories: CATEGORIES, scorecard: { min_sample: minSample, repository: SLUG } }));
  write(d, 'README.md', 'root\n');
  commitAll(d, 'chore: root');

  // 001-a: phases 1 and 2 by Ivan, phase 3 by rust-randy (accepted without approval); history map of a fold.
  write(d, p(F1, 'reviews', 'phase-1', 'route.json'), route(IVAN, 1));
  write(d, p(F1, 'reviews', 'phase-1', 'round-1.md'), round({ phase: 1, k: 1, verdict: 'changes_requested', tdd: 'fail', lenses: ['security'], table: `${NEW_HEAD}\n| R1-01 | blocking | test-quality | security | a.mjs:1 | Weak assertion | Assert the value |\n| R1-02 | note | bogus-cat | security | a.mjs:2 | Odd naming | None |` }));
  write(d, p(F1, 'reviews', 'phase-1', 'round-1-fixes.md'), '| R1-01 | fixed |\n');
  write(d, p(F1, 'reviews', 'phase-1', 'round-2.md'), round({ phase: 1, k: 2, verdict: 'approved', tdd: 'pass', lenses: ['security'], table: NEW_HEAD }));
  write(d, p(F1, 'reviews', 'phase-2', 'route.json'), route(IVAN, 2));
  write(d, p(F1, 'reviews', 'phase-2', 'round-1.md'), round({ phase: 2, k: 1, verdict: 'approved', tdd: 'pass', lenses: ['docs-hygiene'], table: `${OLD_HEAD}\n| R1-01 | note | b.md:3 | Old style finding | None |` }));
  write(d, p(F1, 'reviews', 'phase-3', 'route.json'), route(RANDY, 3));
  write(d, p(F1, 'reviews', 'phase-3', 'round-1.md'), round({ phase: 3, k: 1, verdict: 'changes_requested', tdd: 'unavailable', lenses: ['rust-host'], table: `${NEW_HEAD}\n| R1-01 | blocking | boundary-io | rust-host | lib.rs:9 | Reads the clock | Inject it |` }));
  write(d, p(F1, 'reviews', 'phase-3', 'round-2.md'), round({ phase: 3, k: 2, verdict: 'changes_requested', tdd: 'pass', lenses: ['rust-host'], table: NEW_HEAD }));
  write(d, p(F1, 'reviews', 'phase-3', 'operator-accepted.md'), '---\nphase: 3\naccepted_round: 2\n---\n');
  write(d, p(F1, 'reviews', 'history-map.txt'), `# History fold landing of feat: old commit -> new commit.\n${A.P1} ${A.A3}\n${A.P2} ${A.L1}\n`);
  write(d, p(F1, 'reviews', 'landing.json'), landingRecord({ feature: F1, pr: 11, phases: F1_PHASES, landing: [A.L1] }));
  const s1 = commitAll(d, 'feat: 001-a (#11)');

  // 002-b: not landed (no landing record); its one phase has no routing record.
  write(d, p(F2, 'reviews', 'phase-1', 'round-1.md'), round({ phase: 1, k: 1, verdict: 'approved', tdd: 'pass', lenses: ['security'], table: NEW_HEAD }));
  commitAll(d, 'feat: 002-b');

  // ops/003-c: landed without a recorded squash; follows up 001-a phase 2 and a phase that does not exist.
  write(d, p(F3, 'reviews', 'phase-1', 'route.json'), route(RANDY, 1));
  write(d, p(F3, 'reviews', 'phase-1', 'round-1.md'), round({ phase: 1, k: 1, verdict: 'approved', tdd: 'pass', lenses: ['rust-host'], table: NEW_HEAD }));
  write(d, p(F3, 'reviews', 'landing.json'), landingRecord({ feature: F3, pr: 12, phases: { 1: [A.C1] }, landing: [], followed: ['001-a/phase-2', '009-zz/phase-1'] }));
  commitAll(d, 'fix: 003-c (#12)');

  // The squash record of 001-a, then reverts on main: of the squash, of a phase 3 commit, of an unknown commit.
  write(d, p(F1, 'reviews', 'landing.json'), landingRecord({ feature: F1, pr: 11, phases: F1_PHASES, landing: [A.L1], squash: s1, head: A.H1 }));
  commitAll(d, 'docs(landing): record the squash of 001-a (#13)');
  commitAll(d, `Revert "feat: 001-a (#11)"\n\nThis reverts commit ${s1}.`);
  commitAll(d, `Revert "feat: a phase 3 commit"\n\nThis reverts commit ${A.A4}.`);
  commitAll(d, `Revert "something else"\n\nThis reverts commit ${A.X3}.`);

  if (snapshot) {
    const read = (reruns, flaky) => ({ flaky, read: true, reruns });
    write(d, SNAPSHOT, json({ sources: {
      [A.A1]: read(1, 1), [A.A2]: read(0, 0), [A.A3]: read(0, 0), [A.P1]: read(2, 0),
      [A.A4]: read(0, 0), [A.A5]: read(0, 0), [A.A6]: read(0, 0),
      [A.L1]: read(0, 1), [A.P2]: read(1, 0), [A.H1]: read(3, 0),
      [A.C1]: { read: false }, [A.X2]: read(1, 0),
    } }));
    commitAll(d, 'docs(governance): remote-signal snapshot');
  }
  return { d, s1 };
}

// A stub `gh` that logs its argv and answers from a fixture data file; returns { bin, log }.
function stubGh(data) {
  const dir = tmp('gh-');
  const log = join(dir, 'calls.jsonl');
  const dataFile = join(dir, 'data.json');
  writeFileSync(dataFile, JSON.stringify(data));
  writeFileSync(join(dir, 'gh'), `#!/usr/bin/env node
const fs = require('node:fs');
const args = process.argv.slice(2);
fs.appendFileSync(${JSON.stringify(log)}, JSON.stringify(args) + '\\n');
const data = JSON.parse(fs.readFileSync(${JSON.stringify(dataFile)}, 'utf8'));
const m = /commits\\/([0-9a-f]{40})\\/check-runs\\?.*page=(\\d+)/.exec(args[3] || '');
const entry = m && data[m[1]];
if (!entry || entry === 'fail') { process.stderr.write('stub: not found\\n'); process.exit(1); }
const runs = entry[Number(m[2]) - 1] || [];
process.stdout.write(JSON.stringify({ total_count: entry.flat().length, check_runs: runs }));
`);
  chmodSync(join(dir, 'gh'), 0o755);
  return { bin: dir, log, calls: () => (existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []) };
}

// Runs the script in the fixture; its absence is a failing assertion, never a module error. Refresh runs only through
// cliWith with a gh passed, so no case can reach a real gh.
function card(d, args, extraEnv = {}) {
  assert.ok(existsSync(SCRIPT), 'tooling/speckit/bin/profile-scorecard.mjs does not exist');
  assert.ok(!args.includes('refresh'), 'refresh runs only through cliWith with a ghBin');
  return spawnSync(process.execPath, [SCRIPT, ...args], { cwd: d, encoding: 'utf8', env: { ...process.env, PATH: TRIPWIRE_PATH, ...extraEnv } });
}

// Runs the script's exported cli in a child process with the given git and gh (null: none found in the fixed
// locations; absent: the fixed-location default).
function cliWith(d, args, bins, extraEnv = {}) {
  assert.ok(!args.includes('refresh') || Object.hasOwn(bins, 'ghBin'), 'refresh always gets a ghBin (a stub or null)');
  const code = `const { cli } = await import(${JSON.stringify(pathToFileURL(SCRIPT).href)}); cli(JSON.parse(process.argv[1]), JSON.parse(process.argv[2]));`;
  return spawnSync(process.execPath, ['--input-type=module', '-e', code, JSON.stringify(args), JSON.stringify(bins)], { cwd: d, encoding: 'utf8', env: { ...process.env, PATH: TRIPWIRE_PATH, ...extraEnv } });
}

// Evaluates `body` (an expression over the module `m`) in a child process outside any repository; returns its JSON.
function inModule(body) {
  const code = `const m = await import(${JSON.stringify(pathToFileURL(SCRIPT).href)}); process.stdout.write(JSON.stringify(${body}));`;
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', code], { cwd: tmp('mod-'), encoding: 'utf8', timeout: 60000, env: { ...process.env, PATH: TRIPWIRE_PATH } });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  return JSON.parse(r.stdout);
}

function measure(d, env) {
  const r = card(d, ['measure'], env);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const out = parsed(r.stdout);
  assert.ok(Array.isArray(out), `measure prints a JSON array: ${r.stdout}`);
  return out;
}
const find = (list, feature, phase) => list.find((m) => m.feature === feature && m.phase === String(phase));

function generated(d) {
  const r = card(d, ['generate']);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  return readFileSync(join(d, SCORECARD), 'utf8');
}
const section = (text, heading) => {
  const start = text.indexOf(`## ${heading}\n`);
  assert.ok(start >= 0, `section ${heading} missing`);
  const rest = text.slice(start + heading.length + 4);
  const end = rest.search(/^## /m);
  return end < 0 ? rest : rest.slice(0, end);
};
const tableRows = (text) => text.split('\n').filter((l) => l.startsWith('| ') && !/^\|[-| ]+\|$/.test(l));

test('measure prints every field of the phase measurement for each phase (data-model "Phase measurement")', () => {
  const { d } = fixture();
  const list = measure(d);
  assert.deepEqual(list.map((m) => `${m.feature}#${m.phase}`), [`${F1}#1`, `${F1}#2`, `${F1}#3`, `${F2}#1`, `${F3}#1`]);
  for (const m of list) {
    assert.deepEqual(Object.keys(m).sort(), ['commits', 'feature', 'findings', 'phase', 'profile', 'red_first_failed', 'rounds', 'signals', 'window']);
    assert.deepEqual(Object.keys(m.signals).sort(), ['flaky', 'follow_ups', 'reruns', 'revert_scope', 'reverts']);
    assert.equal(typeof m.window, 'string');
    for (const f of m.findings) assert.deepEqual(Object.keys(f).sort(), ['category', 'id', 'lens', 'severity', 'text']);
  }
  assert.deepEqual(find(list, F1, 1), {
    commits: 2, feature: F1, phase: '1', profile: IVAN, red_first_failed: true, rounds: 2, window: find(list, F1, 1).window,
    findings: [
      { category: 'test-quality', id: 'R1-01', lens: 'security', severity: 'blocking', text: 'Weak assertion' },
      { category: 'uncategorized', id: 'R1-02', lens: 'security', severity: 'note', text: 'Odd naming' },
    ],
    signals: { flaky: 1, follow_ups: 0, reruns: 1, revert_scope: 'feature', reverts: 1 },
  });
});

test('per-phase values: rounds or accepted, red-first failures from any round, commits from the landing record (US7 s13, s16)', () => {
  const { d } = fixture();
  const list = measure(d);
  assert.equal(find(list, F1, 1).red_first_failed, true, 'round 1 fail then round 2 pass is a red-first failure');
  assert.equal(find(list, F1, 2).red_first_failed, false);
  assert.equal(find(list, F1, 3).red_first_failed, true, 'tdd_check unavailable counts');
  assert.equal(find(list, F1, 2).rounds, 1);
  assert.equal(find(list, F1, 3).rounds, 'accepted', 'accepted without approval');
  assert.deepEqual([1, 2, 3].map((n) => find(list, F1, n).commits), [2, 1, 3], 'commit counts equal the landing record');
  assert.equal(find(list, F3, 1).commits, 1);
});

test('a phase without route.json is unattributed and its feature without a landing record is unknown (US7 s3, s14)', () => {
  const { d } = fixture();
  const m = find(measure(d), F2, 1);
  assert.equal(m.profile, 'unattributed');
  assert.equal(m.commits, 'unknown');
  assert.deepEqual(m.signals, { flaky: 'unknown', follow_ups: 'unknown', reruns: 'unknown', revert_scope: 'phase', reverts: 'unknown' });
  const text = generated(d);
  assert.ok(tableRows(section(text, 'Unattributed')).includes(`| routing | ${F2} | phase-1 | 1 |`), section(text, 'Unattributed'));
  assert.ok(!tableRows(section(text, 'Per profile')).some((l) => l.startsWith('| unattributed ')), 'never under a profile');
});

test('findings carry category and lens; old rounds count lens unattributed, unknown categories are listed (US7 s17, FR-017)', () => {
  const { d } = fixture();
  const list = measure(d);
  assert.deepEqual(find(list, F1, 2).findings, [{ category: 'uncategorized', id: 'R1-01', lens: 'unattributed', severity: 'note', text: 'Old style finding' }]);
  assert.deepEqual(find(list, F1, 3).findings, [{ category: 'boundary-io', id: 'R1-01', lens: 'rust-host', severity: 'blocking', text: 'Reads the clock' }]);
  const text = generated(d);
  assert.deepEqual(tableRows(section(text, 'Uncategorized categories')).slice(1), [`| ${F1} | 1 | R1-02 | bogus-cat |`]);
  assert.deepEqual(tableRows(section(text, 'Findings by lens and category')), [
    '| Profile | Lens | Category | Blocking (n) | Notes (n) |',
    `| ${IVAN} | security | test-quality | 1 | 0 |`,
    `| ${IVAN} | security | uncategorized | 0 | 1 |`,
    `| ${IVAN} | unattributed | uncategorized | 0 | 1 |`,
    `| ${RANDY} | rust-host | boundary-io | 1 | 0 |`,
  ]);
});

test('reverts: a squash revert counts once against every phase, feature-level; no squash SHA is unknown (US7 s13, s14)', () => {
  const { d } = fixture();
  const list = measure(d);
  assert.deepEqual([1, 2, 3].map((n) => find(list, F1, n).signals.reverts), [1, 1, 2]);
  assert.deepEqual([1, 2, 3].map((n) => find(list, F1, n).signals.revert_scope), ['feature', 'feature', 'feature']);
  assert.equal(find(list, F3, 1).signals.reverts, 'unknown', 'a landing record without a squash SHA');
  assert.ok(tableRows(section(generated(d), 'Unattributed')).includes(`| reverts | - | ${A.X3} | 1 |`));
});

test('follow-ups come from landing records; one naming no known phase is unattributed (US7 s10)', () => {
  const { d } = fixture();
  const list = measure(d);
  assert.deepEqual([1, 2, 3].map((n) => find(list, F1, n).signals.follow_ups), [0, 1, 0]);
  assert.equal(find(list, F3, 1).signals.follow_ups, 0);
  assert.ok(tableRows(section(generated(d), 'Unattributed')).includes(`| follow_ups | ${F3} | 009-zz/phase-1 | 1 |`));
});

test('CI signals: read sources count (0 when empty), not-read sources are unknown, pre-fold heads map through the history map (US7 s6-s9, s18)', () => {
  const { d } = fixture();
  const list = measure(d);
  assert.deepEqual([1, 2, 3].map((n) => find(list, F1, n).signals.reruns), [1, 2, 0], 'phase 2 gets the rerun on its pre-fold head');
  assert.deepEqual([1, 2, 3].map((n) => find(list, F1, n).signals.flaky), [1, 0, 0], 'read in full and empty is 0');
  assert.equal(find(list, F3, 1).signals.reruns, 'unknown', 'a source that could not be read');
  assert.equal(find(list, F3, 1).signals.flaky, 'unknown');
  const rows = tableRows(section(generated(d), 'Unattributed'));
  assert.ok(rows.includes(`| reruns | ${F1} | ${A.H1} | 3 |`), `the merged head counts unattributed: ${rows.join('\n')}`);
  assert.ok(rows.includes(`| reruns | ${F1} | ${A.P2} | 1 |`), 'a pre-fold head of a landing commit');
  assert.ok(rows.includes(`| flaky | ${F1} | ${A.L1} | 1 |`), 'a landing-bucket commit');
  assert.ok(rows.includes(`| reruns | - | ${A.X2} | 1 |`), 'a head tied to no feature');
});

test('without a snapshot every remote signal is unknown, never 0 (US7 s6, FR-029)', () => {
  const { d } = fixture({ snapshot: false });
  for (const m of measure(d)) {
    assert.equal(m.signals.reruns, 'unknown', `${m.feature}#${m.phase}`);
    assert.equal(m.signals.flaky, 'unknown', `${m.feature}#${m.phase}`);
  }
});

test('the per-profile table shows n next to every aggregate, Ivan first, commits labelled fold-dependent (US7 s1)', () => {
  const { d } = fixture();
  const text = generated(d);
  assert.ok(text.startsWith('<!-- Generated by tooling/speckit/bin/profile-scorecard.mjs generate. Do not edit by hand. -->\n# Implementer profile scorecard\n'), text.slice(0, 200));
  const headings = text.split('\n').filter((l) => l.startsWith('## '));
  assert.deepEqual(headings, ['## Per profile', '## Findings by lens and category', `## Compared with ${IVAN}`, '## Amendment windows', '## Amendment candidates', '## Unattributed', '## Uncategorized categories']);
  const rows = tableRows(section(text, 'Per profile'));
  assert.deepEqual(rows, [
    '| Profile | Phases (n) | Rounds to approval (mean, n) | Accepted without approval (n) | Blocking per phase (mean, n) | Notes per phase (mean, n) | Red-first failures (n) | Commits per phase, fold-dependent (mean, n) | Reverts (n, unknown) | Follow-ups (n) | CI reruns (n, unknown) | Flaky (n, unknown) |',
    `| ${IVAN} | 2 | 1.50 (n=2) | 0 (n=2) | 0.50 (n=2) | 1.00 (n=2) | 1 (n=2) | 1.50 (n=2) | 2 (n=2, unknown=0, feature-level=2) | 1 (n=2, unknown=0) | 3 (n=2, unknown=0) | 1 (n=2, unknown=0) |`,
    `| ${RANDY} | 2 | 1.00 (n=1) | 1 (n=2) | 0.50 (n=2) | 0.00 (n=2) | 1 (n=2) | 2.00 (n=2) | 2 (n=1, unknown=1, feature-level=1) | 0 (n=2, unknown=0) | 0 (n=1, unknown=1) | 0 (n=1, unknown=1) |`,
  ]);
  assert.match(section(text, 'Per profile'), /fold-dependent/);
});

test('a revert of a squash-merge SHA is shown as feature-level on the scorecard, a revert of a phase commit is not (US7 s13, FR-018)', () => {
  const text = generated(fixture().d);
  const rows = tableRows(section(text, 'Per profile'));
  const reverts = (profile) => rows.find((r) => r.startsWith(`| ${profile} |`)).split(' | ')[8];
  // One revert of the 001-a squash counts once against each of its three phases; rust-randy's phase 3 also has a
  // revert of its own commit, which is not feature-level.
  assert.equal(reverts(IVAN), '2 (n=2, unknown=0, feature-level=2)');
  assert.equal(reverts(RANDY), '2 (n=1, unknown=1, feature-level=1)');
  assert.ok(section(text, 'Per profile').includes('feature-level=k: k of the counted reverts come from one revert of a feature\'s squash-merge commit, which counts once against every phase of that pull request.'), section(text, 'Per profile'));
  const { d } = fixture();
  commitAll(d, `Revert "feat: a phase 1 commit"\n\nThis reverts commit ${A.A1}.`);
  const after = tableRows(section(generated(d), 'Per profile'));
  assert.equal(after.find((r) => r.startsWith(`| ${IVAN} |`)).split(' | ')[8], '3 (n=2, unknown=0, feature-level=2)', 'a phase-commit revert adds no feature-level count');
});

test('a comparison below the minimum sample says insufficient data; at or above it shows the values, for every aggregate (US7 s2, FR-020, SC-005)', () => {
  const few = tableRows(section(generated(fixture({ minSample: 5 }).d), `Compared with ${IVAN}`));
  assert.deepEqual(few, [
    `| Aggregate | ${RANDY} (n) | ${IVAN} (n) |`,
    '| Rounds to approval (mean) | insufficient data | 1.50 (n=2) |',
    '| Accepted without approval | insufficient data | 0 (n=2) |',
    '| Blocking per phase (mean) | insufficient data | 0.50 (n=2) |',
    '| Notes per phase (mean) | insufficient data | 1.00 (n=2) |',
    '| Red-first failures | insufficient data | 1 (n=2) |',
    '| Commits per phase, fold-dependent (mean) | insufficient data | 1.50 (n=2) |',
    '| Reverts | insufficient data | 2 (n=2, unknown=0, feature-level=2) |',
    '| Follow-ups | insufficient data | 1 (n=2, unknown=0) |',
    '| CI reruns | insufficient data | 3 (n=2, unknown=0) |',
    '| Flaky | insufficient data | 1 (n=2, unknown=0) |',
  ]);
  const enough = tableRows(section(generated(fixture({ minSample: 1 }).d), `Compared with ${IVAN}`));
  assert.deepEqual(enough.slice(1), [
    '| Rounds to approval (mean) | 1.00 (n=1) | 1.50 (n=2) |',
    '| Accepted without approval | 1 (n=2) | 0 (n=2) |',
    '| Blocking per phase (mean) | 0.50 (n=2) | 0.50 (n=2) |',
    '| Notes per phase (mean) | 0.00 (n=2) | 1.00 (n=2) |',
    '| Red-first failures | 1 (n=2) | 1 (n=2) |',
    '| Commits per phase, fold-dependent (mean) | 2.00 (n=2) | 1.50 (n=2) |',
    '| Reverts | 2 (n=1, unknown=1, feature-level=1) | 2 (n=2, unknown=0, feature-level=2) |',
    '| Follow-ups | 0 (n=2, unknown=0) | 1 (n=2, unknown=0) |',
    '| CI reruns | 0 (n=1, unknown=1) | 3 (n=2, unknown=0) |',
    '| Flaky | 0 (n=1, unknown=1) | 1 (n=2, unknown=0) |',
  ]);
  // The rule applies per aggregate: with a minimum of 2, the aggregates where rust-randy has only one known value
  // say insufficient data and the others show the value.
  const mixed = tableRows(section(generated(fixture({ minSample: 2 }).d), `Compared with ${IVAN}`));
  assert.deepEqual(mixed.slice(1).map((r) => r.split(' | ')[1]), [
    'insufficient data', '1 (n=2)', '0.50 (n=2)', '0.00 (n=2)', '1 (n=2)', '2.00 (n=2)',
    'insufficient data', '0 (n=2, unknown=0)', 'insufficient data', 'insufficient data',
  ]);
});

test('generate is deterministic, uses no network and ignores other local refs; check passes then fails after a hand edit (US7 s4, s5, SC-004)', () => {
  const { d } = fixture();
  const gh = stubGh({});
  const bins = { ghBin: join(gh.bin, 'gh') };
  const r1 = cliWith(d, ['generate'], bins);
  assert.equal(r1.status, 0, r1.stdout + r1.stderr);
  const first = readFileSync(join(d, SCORECARD), 'utf8');
  assert.equal(cliWith(d, ['generate'], bins).status, 0);
  assert.equal(readFileSync(join(d, SCORECARD), 'utf8'), first, 'byte-identical');
  assert.equal(cliWith(d, ['check'], bins).status, 0);
  const m1 = cliWith(d, ['measure'], bins).stdout;

  // Other refs: a branch with a revert of a recorded phase commit, a tag and a remote-tracking ref.
  const head = git(d, 'rev-parse', 'HEAD');
  git(d, 'checkout', '-q', '-b', 'elsewhere');
  git(d, 'commit', '-q', '--allow-empty', '-m', `Revert "x"\n\nThis reverts commit ${A.A1}.`);
  git(d, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
  git(d, 'checkout', '-q', 'main');
  git(d, 'tag', 'v-other', 'elsewhere');
  assert.equal(git(d, 'rev-parse', 'HEAD'), head);
  assert.equal(cliWith(d, ['check'], bins).status, 0, 'other refs do not change the result');
  assert.equal(cliWith(d, ['measure'], bins).stdout, m1);
  assert.deepEqual(gh.calls(), [], 'generate, check and measure never call gh');

  assert.ok(!/\d{4}-\d\d-\d\dT\d\d:\d\d/.test(first), 'no clock time');
  assert.ok(!first.includes(d), 'no absolute path');

  writeFileSync(join(d, SCORECARD), first.replace('| 2 |', '| 9 |'));
  const edited = cliWith(d, ['check'], bins);
  assert.equal(edited.status, 1, edited.stdout + edited.stderr);
  rmSync(join(d, SCORECARD));
  assert.equal(cliWith(d, ['check'], bins).status, 1, 'a missing scorecard differs too');
});

test('refresh queries every head SHA with gh api GET filter=all and writes the snapshot (US7 s18, contract argv)', () => {
  const { d } = fixture({ snapshot: false });
  git(d, 'remote', 'add', 'origin', 'https://example.invalid/other-org/other-repo.git');
  const run = (id, name, conclusion) => ({ conclusion, id, name, status: 'completed' });
  const page1 = [run(1, 'build', 'failure'), ...Array.from({ length: 99 }, (_, i) => run(10 + i, `check-${i}`, 'success'))];
  const data = {
    [A.A1]: [page1, [run(500, 'build', 'success')]],
    [A.H1]: [[run(2, 'test', 'success'), run(3, 'test', 'success')]],
    [A.C1]: 'fail',
  };
  for (const k of ['A2', 'A3', 'A4', 'A5', 'A6', 'L1', 'P1', 'P2']) data[A[k]] = [[]];
  const gh = stubGh(data);
  const r = cliWith(d, ['refresh'], { ghBin: join(gh.bin, 'gh') }, { GH_REPO: 'evil/repo' });
  assert.equal(r.status, 0, r.stdout + r.stderr);

  const calls = gh.calls();
  const url = (sha, page) => `repos/${SLUG}/commits/${sha}/check-runs?filter=all&per_page=100&page=${page}`;
  const expected = ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'L1', 'H1', 'P1', 'P2', 'C1'].map((k) => ['api', '--method', 'GET', url(A[k], 1)]);
  expected.push(['api', '--method', 'GET', url(A.A1, 2)]);
  const key = (c) => JSON.stringify(c);
  assert.deepEqual(calls.map(key).sort(), expected.map(key).sort(), 'exact argv of every call');
  for (const c of calls) assert.ok(!c.includes('-f') && !c.includes('-F') && !c.includes('--field'), key(c));

  const text = readFileSync(join(d, SNAPSHOT), 'utf8');
  assert.ok(text.endsWith('\n'));
  const snap = parsed(text);
  assert.deepEqual(Object.keys(snap), ['sources']);
  const keys = Object.keys(snap.sources);
  assert.deepEqual(keys, [...keys].sort(), 'sorted keys');
  assert.deepEqual(keys.sort(), ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'L1', 'H1', 'P1', 'P2', 'C1'].map((k) => A[k]).sort());
  assert.deepEqual(snap.sources[A.A1], { flaky: 1, read: true, reruns: 1 }, 'one check failed then passed');
  assert.deepEqual(snap.sources[A.H1], { flaky: 0, read: true, reruns: 1 });
  assert.deepEqual(snap.sources[A.C1], { read: false });
  assert.deepEqual(snap.sources[A.A2], { flaky: 0, read: true, reruns: 0 });

  // Generate from the refreshed snapshot: the merged head's rerun is in 001-a's unattributed row (US7 s18).
  const rows = tableRows(section(generated(d), 'Unattributed'));
  assert.ok(rows.includes(`| reruns | ${F1} | ${A.H1} | 1 |`), rows.join('\n'));
  const m = find(measure(d), F1, 1);
  assert.equal(m.signals.reruns, 1);
  assert.equal(m.signals.flaky, 1);
});

test('refresh refuses a recorded SHA that is not 40 hex digits and calls gh for none', () => {
  const { d } = fixture({ snapshot: false });
  write(d, p(F4, 'reviews', 'landing.json'), landingRecord({ feature: F4, pr: 14, phases: { 1: ['abc --method POST'] }, landing: [] }));
  commitAll(d, 'feat: 004-d');
  const gh = stubGh({});
  const r = cliWith(d, ['refresh'], { ghBin: join(gh.bin, 'gh') });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.deepEqual(gh.calls(), []);
  assert.ok(!existsSync(join(d, SNAPSHOT)));
});

test('invalid input and usage: a malformed JSON record exits 1, an unknown mode exits 2', () => {
  const { d } = fixture();
  assert.equal(card(d, ['bogus']).status, 2);
  assert.equal(card(d, []).status, 2);
  write(d, p(F1, 'reviews', 'phase-2', 'route.json'), '{ not json');
  commitAll(d, 'break a record');
  const r = card(d, ['measure']);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.equal(card(d, ['generate']).status, 1);
});

test('the script works only on its working directory: the tests never create or change this repository\'s scorecard or snapshot, and no gate script runs it (US7 s12, FR-024)', () => {
  // The files may exist here (they reach main through the scorecard gate branch, FR-030); only a change is a defect.
  const before = repositoryFiles();
  const { d } = fixture({ snapshot: false });
  const gh = stubGh({ [A.A1]: [[{ name: 'ci', conclusion: 'success' }]] });
  for (const mode of ['refresh', 'generate', 'check', 'measure']) {
    const r = cliWith(d, [mode], { ghBin: join(gh.bin, 'gh') });
    assert.equal(r.status, 0, `${mode}: ${r.stdout}${r.stderr}`);
  }
  assert.ok(existsSync(join(d, SCORECARD)), 'the fixture got the scorecard');
  assert.ok(existsSync(join(d, SNAPSHOT)), 'the fixture got the snapshot');
  assert.deepEqual(repositoryFiles(), before, 'this case left the repository files as they were');
  assert.deepEqual(repositoryFiles(), AT_LOAD, 'no case of this file created or changed them');
  const pkg = parsed(readFileSync(join(root, 'package.json'), 'utf8'));
  for (const [name, cmd] of Object.entries(pkg.scripts)) {
    const rest = cmd.replaceAll(p('tooling', 'speckit', 'test', 'profile-scorecard.test.mjs'), '');
    assert.ok(!rest.includes('profile-scorecard'), `package.json script ${name} runs the scorecard`);
  }
  assert.match(pkg.scripts['test:scripts'], /tooling\/speckit\/test\/profile-scorecard\.test\.mjs/, 'its fixture tests run in CI');
});

// ---------- amendment windows and candidates (US8 s1, s2, s4-s8, FR-022, FR-026, research R11) ----------

// The router's section hash, so the fixture's routing records hold exactly what route.json would (FR-027).
const { sectionHash } = await import(new URL('../bin/lib/profile-section.mjs', import.meta.url));
const AGENTS = (name) => p('.claude', 'agents', `${name}.md`);
const agentFile = (name, heading, body) =>
  `---\nname: ${name}\n---\n\nYou are ${name}.\n\n${body === null ? '' : `## ${heading}\n\n${body}\n\n`}<!-- shared-contract:begin -->\n\n## Inputs\n\nShared.\n\n<!-- shared-contract:end -->\n`;
const ivanFile = (notes) => agentFile(IVAN, 'General notes', notes);
const randyFile = (stack) => agentFile(RANDY, 'Stack: Rust', stack);
const routeWith = (profile, n, hash) => json({ paths: ['x'], phase: String(n), profile, profile_section: hash, rule: 'unmatched' });
const UNKNOWN_HASH = `sha256:${'f'.repeat(64)}`;

// One approved round whose findings table has the given rows: [id, severity, category, lens, finding].
function phaseRecords(d, feature, n, profile, hash, findings) {
  write(d, p(feature, 'reviews', `phase-${n}`, 'route.json'), routeWith(profile, n, hash));
  const rows = findings.map(([id, sev, cat, lens, text]) => `| ${id} | ${sev} | ${cat} | ${lens} | x:1 | ${text} | Fix |`);
  write(d, p(feature, 'reviews', `phase-${n}`, 'round-1.md'), round({ phase: n, k: 1, verdict: 'approved', tdd: 'pass', lenses: ['security'], table: [NEW_HEAD, ...rows].join('\n') }));
}

// A squash-merged main with amendments of both profiles:
//   c0  Ivan without general notes (hash null: the "before-first" window); no rust-randy yet
//   c1  Ivan's general notes G1 and rust-randy's stack section S1
//   001-a (squash) rust-randy phases 1, 2 on S1 (boundary-io twice); Ivan phases 3, 4 on G1 (docs-hygiene twice),
//         phase 5 on the null hash (docs-hygiene once more, before the first window); security once for each profile
//   002-b forks after c1 and records S1; c2 (rust-randy's amendment S2) lands on main before 002-b is squash-merged
//   003-c rust-randy phases 1, 2 on S2: test-quality twice, an unknown category twice
//   004-d rust-randy phases 1, 2 with a hash that matches no window: a11y twice
function windowFixture() {
  const d = tmp('windows-');
  git(d, 'init', '-q', '-b', 'main');
  git(d, 'config', 'user.name', 'T');
  git(d, 'config', 'user.email', 't@example.invalid');
  git(d, 'config', 'commit.gpgsign', 'false');
  write(d, p('tooling', 'speckit', 'governance', 'classes.json'), json({ classes: {}, finding_categories: CATEGORIES, scorecard: { min_sample: 5, repository: SLUG } }));
  write(d, AGENTS(IVAN), ivanFile(null));
  commitAll(d, 'chore: root');
  const G1 = ivanFile('Ivan notes, first version.');
  const S1 = randyFile('Rust rules, first version.');
  const S2 = randyFile('Rust rules, amended: inject the clock.');
  write(d, AGENTS(IVAN), G1);
  write(d, AGENTS(RANDY), S1);
  const c1 = commitAll(d, 'docs(agents): rust-randy and Ivan general notes (#1)');

  phaseRecords(d, F1, 1, RANDY, sectionHash(S1), [['R1-01', 'blocking', 'boundary-io', 'rust-host', 'Reads the clock'], ['R1-02', 'note', 'security', 'security', 'Logs a token name']]);
  phaseRecords(d, F1, 2, RANDY, sectionHash(S1), [['R1-01', 'note', 'boundary-io', 'rust-host', 'Writes to stdout']]);
  phaseRecords(d, F1, 3, IVAN, sectionHash(G1), [['R1-01', 'blocking', 'security', 'security', 'Shell injection'], ['R1-02', 'note', 'docs-hygiene', 'docs-hygiene', 'Stale link']]);
  phaseRecords(d, F1, 4, IVAN, sectionHash(G1), [['R1-01', 'blocking', 'docs-hygiene', 'docs-hygiene', 'Missing heading']]);
  phaseRecords(d, F1, 5, IVAN, null, [['R1-01', 'note', 'docs-hygiene', 'docs-hygiene', 'Old wording']]);
  commitAll(d, 'feat: 001-a (#2)');

  git(d, 'checkout', '-q', '-b', 'feat-b');
  phaseRecords(d, F2, 1, RANDY, sectionHash(S1), [['R1-01', 'blocking', 'scope', 'rust-host', 'Touches another crate']]);
  phaseRecords(d, F2, 2, RANDY, sectionHash(S1), [['R1-01', 'note', 'scope', 'rust-host', 'Edits a lockfile']]);
  commitAll(d, 'feat(002-b): phases 1 and 2');
  git(d, 'checkout', '-q', 'main');
  write(d, AGENTS(RANDY), S2);
  const c2 = commitAll(d, 'docs(agents): amend rust-randy (#3)');
  git(d, 'merge', '-q', '--squash', 'feat-b');
  commitAll(d, 'feat: 002-b (#4)');

  const F3W = p('specs', '003-c');
  phaseRecords(d, F3W, 1, RANDY, sectionHash(S2), [['R1-01', 'blocking', 'test-quality', 'rust-host', 'Asserts on a mock'], ['R1-02', 'note', 'bogus-cat', 'rust-host', 'Odd']]);
  phaseRecords(d, F3W, 2, RANDY, sectionHash(S2), [['R1-01', 'note', 'test-quality', 'rust-host', 'Snapshot only'], ['R1-02', 'note', 'bogus-cat', 'rust-host', 'Odd again']]);
  commitAll(d, 'feat: 003-c (#5)');
  phaseRecords(d, F4, 1, RANDY, UNKNOWN_HASH, [['R1-01', 'blocking', 'a11y', 'rust-host', 'No label']]);
  phaseRecords(d, F4, 2, RANDY, UNKNOWN_HASH, [['R1-01', 'note', 'a11y', 'rust-host', 'No role']]);
  commitAll(d, 'feat: 004-d (#6)');
  return { d, c1, c2, F3W, hashes: { G1: sectionHash(G1), S1: sectionHash(S1), S2: sectionHash(S2) } };
}

test('each phase is in the window of the profile version recorded at routing time, not of its landing (US8 s5, s8, FR-026)', () => {
  const { d, c1, c2, F3W } = windowFixture();
  const list = measure(d);
  const w = (f, n) => find(list, f, n).window;
  assert.deepEqual([w(F1, 1), w(F1, 2)], [c1, c1], 'rust-randy phases on S1 are in the window opened by c1');
  assert.deepEqual([w(F1, 3), w(F1, 4)], [c1, c1], "Ivan's phases on G1 are in the window opened by c1");
  assert.equal(w(F1, 5), 'before-first', 'a phase routed before Ivan had general notes');
  assert.deepEqual([w(F2, 1), w(F2, 2)], [c1, c1], 'an amendment landing between fork and squash does not move the feature (s8)');
  assert.deepEqual([w(F3W, 1), w(F3W, 2)], [c2, c2], 'phases routed after the amendment');
  assert.deepEqual([w(F4, 1), w(F4, 2)], ['unknown', 'unknown'], 'a hash that matches no window');
});

test('the scorecard lists every window per profile with its phases, before and after each amendment separately (US8 s5, s8)', () => {
  const { d, c1, c2, F3W, hashes } = windowFixture();
  assert.deepEqual(tableRows(section(generated(d), 'Amendment windows')), [
    '| Profile | Window | Section hash | Phases (n) | Blocking per phase (mean, n) | Phases |',
    `| ${IVAN} | before-first | none | 1 | 0.00 (n=1) | ${F1}#5 |`,
    `| ${IVAN} | ${c1} | ${hashes.G1} | 2 | 1.00 (n=2) | ${F1}#3, ${F1}#4 |`,
    `| ${RANDY} | before-first | none | 0 | unknown (n=0) | - |`,
    `| ${RANDY} | ${c1} | ${hashes.S1} | 4 | 0.50 (n=4) | ${F1}#1, ${F1}#2, ${F2}#1, ${F2}#2 |`,
    `| ${RANDY} | ${c2} | ${hashes.S2} | 2 | 0.50 (n=2) | ${F3W}#1, ${F3W}#2 |`,
    `| ${RANDY} | window unknown | ${UNKNOWN_HASH} | 2 | 0.50 (n=2) | ${F4}#1, ${F4}#2 |`,
  ]);
});

test('amendment candidates: one category in two phases of one profile in its latest window, every finding quoted (US8 s1, s2, s6, s7, FR-022)', () => {
  const { d, F3W } = windowFixture();
  const text = section(generated(d), 'Amendment candidates');
  assert.deepEqual(tableRows(text), [
    '| Profile | Category | Feature | Phase | Finding | Lens | Severity | Quote |',
    // s6: implementer-ivan is a candidate too; phase 5 (before-first window) is not quoted.
    `| ${IVAN} | docs-hygiene | ${F1} | 3 | R1-02 | docs-hygiene | note | Stale link |`,
    `| ${IVAN} | docs-hygiene | ${F1} | 4 | R1-01 | docs-hygiene | blocking | Missing heading |`,
    // s1: blocking and non-blocking findings of two rust-randy phases after the amendment.
    `| ${RANDY} | test-quality | ${F3W} | 1 | R1-01 | rust-host | blocking | Asserts on a mock |`,
    `| ${RANDY} | test-quality | ${F3W} | 2 | R1-01 | rust-host | note | Snapshot only |`,
  ]);
  // Not candidates: security once per profile (s2); boundary-io only before the latest amendment (s7); scope in a
  // feature that forked before the amendment and landed after it (s8); a11y in the unknown window; uncategorized.
  for (const c of ['security', 'boundary-io', 'scope', 'a11y', 'uncategorized']) assert.ok(!tableRows(text).some((r) => r.includes(` | ${c} | `)), c);
  assert.match(text, /report only/, 'the section says a candidate is a report only');
  assert.match(text, /general notes section/, "Ivan's candidates amend his general notes section");
  assert.match(text, /never the shared contract/);
});

test('without a later amendment the same recurrence is a candidate: the window, not the landing order, decides (US8 s7)', () => {
  const { d, c1 } = windowFixture();
  // Revert rust-randy's section to S1 text: a new window c3 shares S1's hash, and phases recorded with that hash
  // belong to the latest window with it (R11), so boundary-io and scope now recur in the current window.
  write(d, AGENTS(RANDY), randyFile('Rust rules, first version.'));
  const c3 = commitAll(d, 'docs(agents): revert the rust-randy amendment (#7)');
  const list = measure(d);
  assert.equal(find(list, F1, 1).window, c3, 'the latest window with the recorded hash');
  assert.notEqual(c3, c1);
  const rows = tableRows(section(generated(d), 'Amendment candidates'));
  assert.ok(rows.some((r) => r.startsWith(`| ${RANDY} | boundary-io | ${F1} | 1 | R1-01 |`)), rows.join('\n'));
  assert.ok(rows.some((r) => r.startsWith(`| ${RANDY} | scope | ${F2} | 2 | R1-01 |`)), rows.join('\n'));
  assert.ok(!rows.some((r) => r.includes(' | test-quality | ')), 'S2 phases are no longer in the latest window');
});

test('a candidate changes nothing: generate writes only the scorecard, measure and check write nothing (US8 s4)', () => {
  const { d } = windowFixture();
  const tracked = git(d, 'ls-files', '-s');
  assert.equal(card(d, ['measure']).status, 0);
  assert.equal(git(d, 'status', '--porcelain', '--untracked-files=all'), '');
  generated(d);
  assert.equal(git(d, 'status', '--porcelain', '--untracked-files=all'), `?? ${SCORECARD}`);
  assert.equal(card(d, ['check']).status, 0);
  assert.equal(git(d, 'status', '--porcelain', '--untracked-files=all'), `?? ${SCORECARD}`);
  assert.equal(git(d, 'ls-files', '-s'), tracked, 'no gate, lens, bound or class file changed');
  assert.ok(tableRows(section(readFileSync(join(d, SCORECARD), 'utf8'), 'Amendment candidates')).length > 1, 'the fixture has candidates');
});

test('a routing record whose profile_section is not null or a sha256 hash is invalid input (exit 1)', () => {
  const { d } = windowFixture();
  write(d, p(F1, 'reviews', 'phase-1', 'route.json'), routeWith(RANDY, 1, 'md5:abc'));
  commitAll(d, 'break a hash');
  const r = card(d, ['measure']);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stderr, /profile_section/);
});

// SonarCloud round 3 (phase 7): git and gh come from fixed system locations, and the frontmatter regex cannot backtrack.

test('the repository lookup and the revert scan run git from a fixed system location, never a git planted earlier on PATH (round 3 OP-03)', () => {
  const { d } = fixture();
  const real = REAL_GIT;
  assert.ok(real, 'a git in the fixed locations');
  const dir = tmp('planted-git-');
  const log = join(dir, 'calls.txt');
  writeFileSync(join(dir, 'git'), `#!/bin/sh\nprintf '%s\\n' "$*" >> '${log}'\nexec '${real}' "$@"\n`);
  chmodSync(join(dir, 'git'), 0o755);
  const want = card(d, ['measure']);
  assert.equal(want.status, 0, want.stdout + want.stderr);
  const r = card(d, ['measure'], { PATH: `${dir}${delimiter}${TRIPWIRE_PATH}` });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(r.stdout, want.stdout, 'the same measurement');
  const calls = existsSync(log) ? readFileSync(log, 'utf8').split('\n') : [];
  assert.ok(!calls.includes('rev-parse --show-toplevel'), 'the planted git answered the repository lookup');
  assert.ok(!calls.some((c) => c.startsWith('log --format=%B%x1e')), 'the planted git answered the revert scan');
});

test('without a git in the fixed system locations the scorecard refuses cleanly (round 3 OP-03)', () => {
  const { d } = fixture();
  const r = cliWith(d, ['measure'], { gitBin: null });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.equal(r.stdout, '');
  assert.equal(r.stderr, 'profile-scorecard: git not found in /usr/bin, /usr/local/bin, /opt/homebrew/bin, /bin\n');
});

test('refresh never runs a gh planted on PATH: without a gh in the fixed locations every source is unread (round 3 OP-03)', () => {
  const { d } = fixture({ snapshot: false });
  const planted = stubGh({ [A.A1]: [[{ name: 'ci', conclusion: 'success' }]] });
  const r = cliWith(d, ['refresh'], { ghBin: null }, { PATH: `${planted.bin}${delimiter}${TRIPWIRE_PATH}` });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.deepEqual(planted.calls(), [], 'the planted gh ran');
  const snap = parsed(readFileSync(join(d, SNAPSHOT), 'utf8'));
  assert.equal(Object.keys(snap.sources).length, 11);
  for (const [sha, source] of Object.entries(snap.sources)) assert.deepEqual(source, { read: false }, sha);
});

test('the frontmatter line regex matches exactly the lines and groups it matched before, and in linear time (round 3 OP-04)', () => {
  const table = [
    ['verdict: approved', ['verdict', 'approved']],
    ['verdict:approved', ['verdict', 'approved']],
    ['verdict:', ['verdict', '']],
    ['verdict:   ', ['verdict', '']],
    ['lenses: [a, b]  ', ['lenses', '[a, b]  ']],
    ['tdd_check:\t"pass"', ['tdd_check', '"pass"']],
    ['key: a: b', ['key', 'a: b']],
    ['phase: 3 # c', ['phase', '3 # c']],
    ['key: \u00a0x', ['key', 'x']],
    ['key:\r', ['key', '']],
    ['key:\u2028 x', ['key', 'x']],
    ['key: value\r', null],
    ['key: a\u2028b', null],
    ['Key: x', null],
    ['a-b: x', null],
    [': x', null],
    ['key x', null],
    [' key: x', null],
  ];
  const got = inModule(`${JSON.stringify(table.map(([line]) => line))}.map((l) => { const r = m.FRONTMATTER_LINE.exec(l); return r && [r[1], r[2]]; })`);
  assert.deepEqual(got, table.map(([, want]) => want));
  // A line of many blanks and then a terminator made the old /^([a-z_]+):\s*(.*)$/ try every split: seconds, not ms.
  const ms = inModule('(() => { const s = "a:" + " ".repeat(100000) + "x\\r"; const t = process.hrtime.bigint(); const r = m.FRONTMATTER_LINE.exec(s); return [r, Number((process.hrtime.bigint() - t) / 1000000n)]; })()');
  assert.equal(ms[0], null);
  assert.ok(ms[1] < 500, `took ${ms[1]} ms`);
});

// SonarCloud round 3 (phase 8): the amendment windows run git from the fixed system location too.

test('the amendment windows run git from a fixed system location, never a git planted earlier on PATH (phase 8 round 3 OP-01)', () => {
  const { d } = windowFixture();
  const dir = tmp('planted-git-');
  const log = join(dir, 'calls.txt');
  writeFileSync(join(dir, 'git'), `#!/bin/sh\nprintf '%s\\n' "$*" >> '${log}'\nexec '${REAL_GIT}' "$@"\n`);
  chmodSync(join(dir, 'git'), 0o755);
  const want = generated(d);
  const r = card(d, ['generate'], { PATH: `${dir}${delimiter}${TRIPWIRE_PATH}` });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(readFileSync(join(d, SCORECARD), 'utf8'), want, 'the same scorecard, windows included');
  assert.ok(want.includes('## Amendment windows'), 'the scorecard has its windows');
  const calls = existsSync(log) ? readFileSync(log, 'utf8').split('\n') : [];
  assert.ok(!calls.some((c) => c.startsWith('log --first-parent')), 'the planted git answered an amendment-window log');
  assert.ok(!calls.some((c) => c.startsWith('show ')), 'the planted git answered an amendment-window show');
});

// Keep this case last: it also checks every case above.
test('no case reaches a real git or gh through PATH: every run of the script uses the fixed-location git and a passed or absent gh', () => {
  const { d } = windowFixture();
  for (const mode of ['measure', 'generate', 'check']) assert.equal(card(d, [mode]).status, 0, mode);
  const gh = stubGh({});
  assert.equal(cliWith(d, ['refresh'], { ghBin: join(gh.bin, 'gh') }).status, 0);
  assert.equal(cliWith(d, ['refresh'], { ghBin: null }).status, 0);
  assert.throws(() => card(d, ['refresh']), /ghBin/, 'refresh without a passed gh is refused by the helper');
  assert.throws(() => cliWith(d, ['refresh'], {}), /ghBin/, 'refresh without a passed gh is refused by the helper');
  assert.deepEqual(tripwireCalls(), [], 'a git or gh found on PATH ran');
});
