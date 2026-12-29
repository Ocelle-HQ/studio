// The freshness comparison and gate rows in <feature>/approvals.md (spec 026 US1 to US3, FR-001 to FR-012; plan D2,
// D3, D5, D7, D8; data-model.md Gate row, Gate-only change). Every case runs through both implementations: the story
// extension's story_same_code (the installed .specify copy, sourced under set -euo pipefail) and the node port
// sameArchitectureContent with this suite's own git readers. Each must give the expected answer, which also checks
// that they agree (US3, SC-003).
//
// One SHA-1 fixture repository (the installed story extension, tooling/speckit/bin, feature ops/001-a whose
// approvals.md is written by the real record-gate.sh) with base commit A and one branch per case; one SHA-256
// repository for S7 and its T8 sub-case (plan D8). Identities use example.invalid; the operator id is a fixture id
// set in the child environment only.
// Run: node --test tooling/speckit/test/same-content.test.mjs
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { sameArchitectureContent } from '../bin/architecture-evidence.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../..');
const F = 'ops/001-a';
const P = `${F}/approvals.md`;
const COMMON = '.specify/extensions/story/scripts/common.sh';
const RECORD = 'tooling/speckit/bin/record-gate.sh';
const OPERATOR_ID = 'fixture-operator';
const HEAD40 = '0123456789abcdef'.repeat(3).slice(0, 40);
const HEAD64 = '0123456789abcdef'.repeat(4);
const STDIO = ['ignore', 'pipe', 'pipe'];

const temps = [];
after(() => temps.forEach((d) => rmSync(d, { recursive: true, force: true })));

const env = { ...process.env, GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_DATE: '2026-12-28T00:00:00Z', GIT_COMMITTER_DATE: '2026-12-28T00:00:00Z' };
delete env.SPECIFY_FEATURE_DIRECTORY;
delete env.STUDIO_OPERATOR;
const git = (d, ...args) => execFileSync('git', args, { cwd: d, encoding: 'utf8', env, stdio: STDIO }).trim();
const head = (d) => git(d, 'rev-parse', 'HEAD');

function temp(prefix) {
  const d = realpathSync(mkdtempSync(join(tmpdir(), prefix)));
  temps.push(d);
  return d;
}

function write(d, path, body) {
  const f = join(d, path);
  mkdirSync(dirname(f), { recursive: true });
  writeFileSync(f, body);
}

function commitAll(d, message) {
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '--allow-empty', '-m', message);
  return head(d);
}

/** The real record-gate.sh, with the operator id in the child environment only. */
function gate(d, ...args) {
  const p = spawnSync('bash', [RECORD, ...args], { cwd: d, encoding: 'utf8', env: { ...env, STUDIO_OPERATOR: OPERATOR_ID } });
  assert.equal(p.status, 0, `record-gate.sh ${args.join(' ')}: ${p.stdout} ${p.stderr}`);
  return head(d);
}

/**
 * A fixture repository: a0 has no approvals.md, a1 has the spec gate row, A adds the plan gate row (two rows, so a
 * reorder is possible).
 */
function fixture(format) {
  const d = temp(`same-content-${format}-`);
  git(d, 'init', '-q', '-b', 'main', `--object-format=${format}`);
  git(d, 'config', 'user.name', 'Synthetic fixture');
  git(d, 'config', 'user.email', 'fixture@example.invalid');
  git(d, 'config', 'commit.gpgsign', 'false');
  git(d, 'config', 'core.fileMode', 'true');
  cpSync(join(root, '.specify/extensions/story'), join(d, '.specify/extensions/story'), { recursive: true });
  cpSync(join(root, 'tooling/speckit/bin'), join(d, 'tooling/speckit/bin'), { recursive: true });
  write(d, '.specify/feature.json', `${JSON.stringify({ feature_directory: F })}\n`);
  write(d, 'triage/001-a.md', '---\ntriage: 001\nclass: bug-fix\nareas: []\nstatus: approved\n---\n# Triage fixture\n');
  write(d, `${F}/op.md`, '---\ntriage: triage/001-a.md\n---\n# Op fixture\n');
  write(d, `${F}/triage.ref`, 'triage/001-a.md\n');
  write(d, `${F}/spec.md`, '# Spec fixture\n');
  write(d, `${F}/plan.md`, '# Plan fixture\n');
  write(d, `${F}/tasks.md`, '# Tasks fixture\n\n## Phase 1: Fixture\n\n- [ ] T001 fixture task\n');
  write(d, 'src/app.txt', 'version 1\n');
  const a0 = commitAll(d, 'chore: fixture base');
  const a1 = gate(d, 'spec', 'approve');
  const A = gate(d, 'plan', 'approve');
  return { d, a0, a1, A };
}

const sha1 = fixture('sha1');
let sha256Repo;
const sha256 = () => (sha256Repo ??= fixture('sha256'));

let branches = 0;
/** A new branch from `from` in repository `d`; `change` makes and commits the case; returns the new HEAD. */
function on(d, from, change) {
  git(d, 'checkout', '-q', '-b', `case-${branches += 1}`, from);
  change();
  return head(d);
}

const cell = (v) => (Buffer.isBuffer(v) ? v : Buffer.from(v, 'utf8'));
/** One gate row as bytes; every field can be overridden, the note and the line end as bytes. */
function row({ at = '2026-12-28T10:00:00Z', gate: g = 'feature', choice = 'approve', operator = OPERATOR_ID, head: h = HEAD40, note = '-', end = '\n' } = {}) {
  return Buffer.concat([cell(`| ${at} | ${g} | ${choice} | human:${operator} | ${h} | `), cell(note), cell(` |${end}`)]);
}

function append(d, bytes) {
  writeFileSync(join(d, P), Buffer.concat([readFileSync(join(d, P)), cell(bytes)]));
}

/** A branch from A whose one commit appends `bytes` to approvals.md. */
const appended = (repo, bytes) => on(repo.d, repo.A, () => { append(repo.d, bytes); commitAll(repo.d, 'docs: append to approvals.md'); });

/** story_same_code A B F in the fixture, sourced under set -euo pipefail. Returns the exit status. */
function bash(d, a, b, extraEnv = {}) {
  const p = spawnSync('bash', ['-c', 'set -euo pipefail; source "$1"; story_same_code "$2" "$3" "$4"', 'same-content', COMMON, a, b, F],
    { cwd: d, encoding: 'utf8', env: { ...env, ...extraEnv } });
  return p.status;
}

/** The suite's injected readers (plan D7): text and bytes, run in the fixture. */
const readers = (d) => ({
  text: (...args) => execFileSync('git', args, { cwd: d, encoding: 'utf8', env, stdio: STDIO }),
  bytes: (...args) => execFileSync('git', args, { cwd: d, env, stdio: STDIO }),
});

function node(d, a, b, r = readers(d)) {
  return sameArchitectureContent(r.text, F, a, b, r.bytes);
}

/** Both implementations give `want` (true: same content, exit 0; false: different, exit 1) for A, B. */
function both(d, a, b, want) {
  assert.deepEqual({ bash: bash(d, a, b), node: node(d, a, b) }, { bash: want ? 0 : 1, node: want });
}

// ---- Same content: gate rows only (US1, FR-001) ----

test('S1 record-gate.sh feature approve after A: same content in both', () => {
  const B = on(sha1.d, sha1.A, () => gate(sha1.d, 'feature', 'approve'));
  both(sha1.d, sha1.A, B, true);
});

test('S2 record-gate.sh plan approve with a note: same content in both', () => {
  const B = on(sha1.d, sha1.A, () => gate(sha1.d, 'plan', 'approve', 'plan approved after round 2 — naïve check'));
  both(sha1.d, sha1.A, B, true);
});

test('S3 three gate rows over three commits, A compared to the last: same content in both', () => {
  const B = on(sha1.d, sha1.A, () => {
    gate(sha1.d, 'fold-phase-1', 'accept');
    gate(sha1.d, 'feature', 'approve', 'all phases approved');
    gate(sha1.d, 'land', 'approve');
  });
  both(sha1.d, sha1.A, B, true);
});

test('S3 two gate rows appended in one commit: same content in both', () => {
  const B = appended(sha1, Buffer.concat([row({ gate: 'feature' }), row({ gate: 'land', note: 'second row' })]));
  both(sha1.d, sha1.A, B, true);
});

test('S4 a gate row plus changes under the feature reviews/ and the knowledge runs dir: same content in both', () => {
  const B = on(sha1.d, sha1.A, () => {
    gate(sha1.d, 'feature', 'approve');
    write(sha1.d, `${F}/reviews/phase-1/notes.md`, '# Review notes\n');
    write(sha1.d, 'knowledge/speckit-flows/runs/001-a.md', '# Run summary\n');
    commitAll(sha1.d, 'docs: review evidence and run summary');
  });
  both(sha1.d, sha1.A, B, true);
});

test('S5 a hand-written row with a 40-hex HEAD and a note of 200 four-byte UTF-8 characters (800 bytes): same in both', () => {
  const note = '\u{1F600}'.repeat(200);
  assert.equal(Buffer.byteLength(note), 800);
  both(sha1.d, sha1.A, appended(sha1, row({ note })), true);
});

test('S6 a note of 200 legacy 6-byte sequences (1200 bytes): same content in both', () => {
  const note = Buffer.concat(Array.from({ length: 200 }, () => Buffer.from([0xfc, 0x84, 0x80, 0x80, 0x80, 0x80])));
  assert.equal(note.length, 1200);
  both(sha1.d, sha1.A, appended(sha1, row({ note })), true);
});

// Upper bounds that record-gate.sh still writes (data-model.md Gate row, every field at its limit).
for (const [name, fields] of [
  ['the time 2026-12-31T23:59:59Z (month 12, day 31, hour 23, minute and second 59)', { at: '2026-12-31T23:59:59Z' }],
  ['the time 2026-01-01T00:00:00Z (lowest month, day, hour, minute and second)', { at: '2026-01-01T00:00:00Z' }],
  ['a gate of 40 bytes', { gate: `${'a'.repeat(19)}-${'b'.repeat(20)}` }],
  ['a gate with digits', { gate: 'fold-phase-12' }],
  ['a choice of 24 bytes', { choice: `${'c'.repeat(11)}-${'d'.repeat(12)}` }],
  ['an operator of 64 characters from letters, digits, dot, underscore and hyphen', { operator: `Op.er_at-or9${'x'.repeat(52)}` }],
  ['a note of 200 ASCII bytes', { note: 'n'.repeat(200) }],
  ['a note of one byte', { note: 'y' }],
]) {
  test(`S5 boundary: a row with ${name}: same content in both`, () => {
    both(sha1.d, sha1.A, appended(sha1, row(fields)), true);
  });
}

test('S7 SHA-256 repository: record-gate.sh feature approve (a 64-hex row): same content in both', () => {
  const r = sha256();
  const B = on(r.d, r.A, () => gate(r.d, 'feature', 'approve'));
  assert.match(readFileSync(join(r.d, P), 'utf8').trim().split('\n').at(-1), / [0-9a-f]{64} \| - \|$/);
  both(r.d, r.A, B, true);
});

// ---- Different content (US2, FR-002, FR-003, FR-007) ----

test('T1 a source file changes: different in both', () => {
  const B = on(sha1.d, sha1.A, () => { write(sha1.d, 'src/app.txt', 'version 2\n'); commitAll(sha1.d, 'feat: code'); });
  both(sha1.d, sha1.A, B, false);
});

test('T2 a gate row and a source file change in the same commit: different in both', () => {
  const B = on(sha1.d, sha1.A, () => {
    append(sha1.d, row());
    write(sha1.d, 'src/app.txt', 'version 2\n');
    commitAll(sha1.d, 'feat: code with a gate row');
  });
  both(sha1.d, sha1.A, B, false);
});

for (const file of ['spec.md', 'plan.md', 'tasks.md', 'op.md', 'triage.ref']) {
  test(`T3 ${file} of the feature changes: different in both`, () => {
    const B = on(sha1.d, sha1.A, () => {
      writeFileSync(join(sha1.d, F, file), `${readFileSync(join(sha1.d, F, file), 'utf8')}changed\n`);
      commitAll(sha1.d, `docs: change ${file}`);
    });
    both(sha1.d, sha1.A, B, false);
  });
}

/** A branch from A whose one commit rewrites approvals.md with `edit` (text to text). */
const edited = (edit) => on(sha1.d, sha1.A, () => {
  write(sha1.d, P, edit(readFileSync(join(sha1.d, P), 'utf8')));
  commitAll(sha1.d, 'docs: edit approvals.md');
});
const rows = (text) => text.split('\n').filter((l) => /^\| [0-9]{4}-/.test(l));

test('T4 an existing row edited: different in both', () => {
  const B = edited((t) => t.replace('| spec | approve |', '| spec | reject |'));
  both(sha1.d, sha1.A, B, false);
});

test('T4 an existing row edited and a gate row appended: different in both', () => {
  const B = edited((t) => `${t.replace('| plan | approve |', '| plan | reject |')}${row().toString('utf8')}`);
  both(sha1.d, sha1.A, B, false);
});

test('T5 an existing row removed: different in both', () => {
  const B = edited((t) => t.replace(`${rows(t)[0]}\n`, ''));
  both(sha1.d, sha1.A, B, false);
});

test('T5 an existing row removed and a gate row appended: different in both', () => {
  const B = edited((t) => `${t.replace(`${rows(t)[0]}\n`, '')}${row().toString('utf8')}`);
  both(sha1.d, sha1.A, B, false);
});

test('T6 two rows reordered: different in both', () => {
  const B = edited((t) => { const [r1, r2] = rows(t); return t.replace(`${r1}\n${r2}\n`, `${r2}\n${r1}\n`); });
  both(sha1.d, sha1.A, B, false);
});

test('T7 the header line changed: different in both', () => {
  const B = edited((t) => t.replace('# Operator decisions', '# Operator decision'));
  both(sha1.d, sha1.A, B, false);
});

const CR = Buffer.from([0x0d]);
const ESC = Buffer.from([0x1b]);
const NUL = Buffer.from([0x00]);
// Appended text that is not one or more complete gate rows (US2 scenario 4; data-model.md Gate row, every field).
for (const [name, bytes] of [
  ['free text', 'hello, this is not a gate row\n'],
  ['a 39-hex HEAD', row({ head: HEAD40.slice(1) })],
  ['a 41-hex HEAD', row({ head: `${HEAD40}0` })],
  ['a 64-hex HEAD in the SHA-1 fixture', row({ head: HEAD64 })],
  ['an upper-case hex HEAD', row({ head: HEAD40.toUpperCase() })],
  ['an extra cell', Buffer.concat([row({ end: '' }), cell(' extra |\n')])],
  ['a missing cell', cell(`| 2026-12-28T10:00:00Z | feature | approve | human:${OPERATOR_ID} | ${HEAD40} |\n`)],
  ['a gate of 41 bytes', row({ gate: `${'a'.repeat(20)}-${'b'.repeat(20)}` })],
  ['gate architecture', row({ gate: 'architecture' })],
  ['an upper-case gate', row({ gate: 'Feature' })],
  ['a gate starting with a hyphen', row({ gate: '-feature' })],
  ['a gate with a double hyphen', row({ gate: 'fold--phase' })],
  ['a choice of 25 bytes', row({ choice: `${'c'.repeat(12)}-${'d'.repeat(12)}` })],
  ['a choice with a digit', row({ choice: 'approve2' })],
  ['an operator of 65 characters', row({ operator: 'o'.repeat(65) })],
  ['an operator with a character outside the set', row({ operator: 'fixture!operator' })],
  ['an empty operator', row({ operator: '' })],
  ['an operator cell without human:', Buffer.from(row().toString('utf8').replace('human:', ''))],
  ['month 13', row({ at: '2026-13-01T10:00:00Z' })],
  ['month 00', row({ at: '2026-00-01T10:00:00Z' })],
  ['day 32', row({ at: '2026-12-32T10:00:00Z' })],
  ['day 00', row({ at: '2026-12-00T10:00:00Z' })],
  ['hour 24', row({ at: '2026-12-28T24:00:00Z' })],
  ['minute 60', row({ at: '2026-12-28T10:60:00Z' })],
  ['second 60', row({ at: '2026-12-28T10:00:60Z' })],
  ['a time without Z', row({ at: '2026-12-28T10:00:00' })],
  ['a note of 201 ASCII bytes', row({ note: 'n'.repeat(201) })],
  ['a note of 1201 bytes with 200 bytes outside 0x80-0xBF',
    row({ note: Buffer.concat([...Array.from({ length: 199 }, () => Buffer.from([0xfc, 0x84, 0x80, 0x80, 0x80, 0x80])), Buffer.from([0xfc, 0x80, 0x80, 0x80, 0x80, 0x80, 0x80])]) })],
  ['an empty note', row({ note: '' })],
  ['a CR mid-note', row({ note: Buffer.concat([cell('before'), CR, cell('after')]) })],
  ['an ESC sequence in the note', row({ note: Buffer.concat([ESC, cell('[31mred'), ESC, cell('[0m')]) })],
  ['a SOH byte (0x01) in the note', row({ note: Buffer.concat([cell('a'), Buffer.from([0x01]), cell('b')]) })],
  ['a TAB in the note', row({ note: 'tab\there' })],
  ['a 0x1F byte in the note', row({ note: Buffer.concat([cell('a'), Buffer.from([0x1f]), cell('b')]) })],
  ['a DEL byte (0x7F) in the note', row({ note: Buffer.concat([cell('a'), Buffer.from([0x7f]), cell('b')]) })],
  ['a NUL in the note', row({ note: Buffer.concat([cell('a'), NUL, cell('b')]) })],
  ['a row ending in CR LF', row({ end: '\r\n' })],
  ['a trailing space', row({ end: ' \n' })],
  ['a leading space', Buffer.concat([cell(' '), row()])],
  ['a double space after the first bar', Buffer.from(row().toString('utf8').replace('| 2026', '|  2026'))],
  ['a row without its final LF', row({ end: '' })],
  ['an empty line', '\n'],
  ['a gate row followed by free text', Buffer.concat([row(), cell('free text\n')])],
  ['free text followed by a gate row', Buffer.concat([cell('free text\n'), row()])],
]) {
  test(`T8 appended ${name}: different in both`, () => {
    both(sha1.d, sha1.A, appended(sha1, bytes), false);
  });
}

test('T8 appended a 40-hex HEAD in the SHA-256 fixture of S7: different in both', () => {
  const r = sha256();
  both(r.d, r.A, appended(r, row({ head: HEAD40 })), false);
});

test('T8 A\'s approvals.md without a final LF and a valid gate row appended at B: different in both', () => {
  const a = on(sha1.d, sha1.A, () => {
    const t = readFileSync(join(sha1.d, P));
    writeFileSync(join(sha1.d, P), t.subarray(0, t.length - 1));
    commitAll(sha1.d, 'docs: approvals.md without a final LF');
  });
  git(sha1.d, 'checkout', '-q', '-b', `case-${branches += 1}`, a);
  append(sha1.d, row());
  const B = commitAll(sha1.d, 'docs: gate row joined to the last line');
  both(sha1.d, a, B, false);
});

test('T9 approvals.md absent at A, present at B: different in both', () => {
  both(sha1.d, sha1.a0, sha1.a1, false);
});

test('T10 approvals.md deleted at B: different in both', () => {
  const B = on(sha1.d, sha1.A, () => { unlinkSync(join(sha1.d, P)); commitAll(sha1.d, 'docs: delete approvals.md'); });
  both(sha1.d, sha1.A, B, false);
});

test('T11 approvals.md mode changed to 100755 with a gate row appended: different in both', () => {
  const B = on(sha1.d, sha1.A, () => {
    append(sha1.d, row());
    chmodSync(join(sha1.d, P), 0o755);
    git(sha1.d, 'add', '-A');
    git(sha1.d, 'update-index', '--chmod=+x', '--', P);
    git(sha1.d, 'commit', '-q', '-m', 'docs: executable approvals.md');
  });
  assert.match(git(sha1.d, 'ls-tree', B, '--', P), /^100755 blob /);
  both(sha1.d, sha1.A, B, false);
});

test('T11 approvals.md replaced by a symlink to a file holding A\'s rows and a gate row: different in both', () => {
  const B = on(sha1.d, sha1.A, () => {
    const t = Buffer.concat([readFileSync(join(sha1.d, P)), row()]);
    write(sha1.d, `${F}/approvals-real.md`, t);
    unlinkSync(join(sha1.d, P));
    execFileSync('ln', ['-s', 'approvals-real.md', join(sha1.d, P)]);
    commitAll(sha1.d, 'docs: approvals.md as a symlink');
  });
  both(sha1.d, sha1.A, B, false);
});

test('T12 A or B is not a commit: different in both', () => {
  const B = on(sha1.d, sha1.A, () => gate(sha1.d, 'feature', 'approve'));
  const missing = 'f'.repeat(40);
  const tree = git(sha1.d, 'rev-parse', `${B}^{tree}`);
  const blob = git(sha1.d, 'rev-parse', `${B}:${P}`);
  for (const [a, b] of [[missing, B], [sha1.A, missing], [sha1.A, tree], [sha1.A, blob], [tree, B]]) {
    assert.deepEqual({ a, b, bash: bash(sha1.d, a, b), node: node(sha1.d, a, b) }, { a, b, bash: 1, node: false });
  }
});

test('T13 S1 compared in reverse (a gate row removed from A to B): different in both', () => {
  const B = on(sha1.d, sha1.A, () => gate(sha1.d, 'feature', 'approve'));
  both(sha1.d, B, sha1.A, false);
});

test('T14 S1 through sameArchitectureContent without the fifth argument (node only): different', () => {
  const B = on(sha1.d, sha1.A, () => gate(sha1.d, 'feature', 'approve'));
  const { text } = readers(sha1.d);
  assert.equal(sameArchitectureContent(text, F, sha1.A, B), false);
  assert.equal(sameArchitectureContent(text, F, sha1.A, B, 'not a function'), false);
});

test('T15 story_same_code under set -euo pipefail leaves no RETURN trap and no temporary files, and the caller runs on (bash only)', () => {
  const B = on(sha1.d, sha1.A, () => gate(sha1.d, 'feature', 'approve'));
  const scratch = temp('same-content-tmp-');
  const script = [
    'set -euo pipefail',
    'source "$1"',
    'outer() {',
    '  local before=kept',
    '  if story_same_code "$2" "$3" "$4"; then echo answer:same; else echo answer:different; fi',
    '  echo "outer-after:$before"',
    '}',
    'outer "$@"',
    'printf "trap:[%s]\\n" "$(trap -p RETURN)"',
    'echo next-line',
  ].join('\n');
  for (const [a, b] of [[sha1.A, B], [B, sha1.A]]) {
    const p = spawnSync('bash', ['-c', script, 'same-content', COMMON, a, b, F], { cwd: sha1.d, encoding: 'utf8', env: { ...env, TMPDIR: scratch } });
    assert.equal(p.status, 0, p.stderr);
    assert.match(p.stdout, /^answer:(same|different)\nouter-after:kept\ntrap:\[\]\nnext-line\n$/);
    assert.deepEqual(readdirSync(scratch), []);
  }
});

/** A directory holding a `git` wrapper that answers `rev-parse --show-object-format` with `answer`, or fails. */
function objectFormatWrapper(answer) {
  const dir = temp('same-content-git-');
  const real = execFileSync('sh', ['-c', 'command -v git'], { encoding: 'utf8', env }).trim();
  const reply = answer === null ? 'echo "fatal: fixture failure" >&2; exit 128' : `echo ${answer}; exit 0`;
  writeFileSync(join(dir, 'git'), `#!/bin/sh\nif [ "$1" = rev-parse ] && [ "$2" = --show-object-format ]; then ${reply}; fi\nexec "${real}" "$@"\n`);
  chmodSync(join(dir, 'git'), 0o755);
  return dir;
}

/** The suite's readers, with `rev-parse --show-object-format` answered by `answer`, or failing. */
function objectFormatReaders(d, answer) {
  const r = readers(d);
  const wrap = (read, encode) => (...args) => {
    if (args[0] === 'rev-parse' && args.includes('--show-object-format')) {
      if (answer === null) throw new Error('fixture failure');
      return encode(`${answer}\n`);
    }
    return read(...args);
  };
  return { text: wrap(r.text, (s) => s), bytes: wrap(r.bytes, (s) => Buffer.from(s)) };
}

for (const [name, answer] of [['fails', null], ['answers md5', 'md5'], ['answers sha256 in the SHA-1 fixture', 'sha256'], ['answers nothing', '']]) {
  test(`T16 git rev-parse --show-object-format ${name}: S1 is different in both`, () => {
    const B = on(sha1.d, sha1.A, () => gate(sha1.d, 'feature', 'approve'));
    const path = `${objectFormatWrapper(answer)}${delimiter}${env.PATH}`;
    assert.deepEqual({ bash: bash(sha1.d, sha1.A, B, { PATH: path }), node: node(sha1.d, sha1.A, B, objectFormatReaders(sha1.d, answer)) },
      { bash: 1, node: false });
  });
}
