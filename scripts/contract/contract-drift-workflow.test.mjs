// The scheduled drift workflow's exit-code mapping (US3, FR-007, FR-008; contracts/drift-exit-codes.md), offline.
// Run test: the drift step's `run:` block, taken from .github/workflows/contract-drift.yml as text, runs under bash with
// a stub `node` first on PATH that exits with a chosen code, so nothing is fetched. Table test: the exit codes 0 to 5
// as each source states them in its own form, anchored on headings and blocks, never on line numbers.
// Node built-ins only; child output is captured and asserted on, never echoed.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8');
const WORKFLOW = read('.github/workflows/contract-drift.yml');
const STEP_NAME = 'Compare upstream contract files with PIN.json';

const dirs = [];
after(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
});
const temp = (prefix) => {
  const d = mkdtempSync(join(tmpdir(), prefix));
  dirs.push(d);
  return d;
};

/** The `run: |` block of the drift step, its indentation removed. */
function runBlock(text) {
  const lines = text.split('\n');
  const start = lines.findIndex((l) => l.trim() === `- name: ${STEP_NAME}`);
  assert.notEqual(start, -1, 'the drift step exists');
  const stepIndent = lines[start].indexOf('-');
  let i = start + 1;
  while (i < lines.length && !/^\s*run: \|\s*$/.test(lines[i])) {
    assert.equal(lines[i].trim() === '' || lines[i].search(/\S/) > stepIndent, true, 'run: belongs to the drift step');
    i += 1;
  }
  assert.equal(i < lines.length, true, 'the drift step has a run: | block');
  const keyIndent = lines[i].search(/\S/);
  const body = [];
  for (i += 1; i < lines.length && (lines[i].trim() === '' || lines[i].search(/\S/) > keyIndent); i += 1) body.push(lines[i]);
  const indent = Math.min(...body.filter((l) => l.trim()).map((l) => l.search(/\S/)));
  return body.map((l) => l.slice(indent)).join('\n').trimEnd() + '\n';
}

/** The step's `case` arms: pattern (`0`, `1`, …, `*`) -> the arm's body text. */
function caseArms(block) {
  const arms = new Map();
  const caseText = /^case "\$code" in\n([\s\S]*?)^esac$/m.exec(block);
  assert.ok(caseText, 'the step maps the exit code with a case statement');
  for (const m of caseText[1].matchAll(/^\s*(\d+|\*)\)\s*(.*?)\s*;;\s*$/gm)) arms.set(m[1], m[2]);
  return arms;
}

/** An arm's message: the `msg="…"` value, `$code` replaced by `code`. */
function armMessage(body, code) {
  const m = /^msg="((?:[^"\\]|\\.)*)"$/.exec(body);
  assert.ok(m, `arm ${code} sets msg`);
  return m[1].replaceAll('$code', String(code));
}

const BLOCK = runBlock(WORKFLOW);
const ARMS = caseArms(BLOCK);

/** Run the step as GitHub's `shell: bash` does, with a stub `node` that exits `code`; returns the exit status, stdout and the summary file. */
function runStep(code) {
  const bin = temp('drift-wf-bin-');
  writeFileSync(join(bin, 'node'), `#!/bin/sh\nexit ${code}\n`);
  chmodSync(join(bin, 'node'), 0o755);
  const summary = join(temp('drift-wf-summary-'), 'summary.md');
  writeFileSync(summary, '');
  const env = { ...process.env, PATH: `${bin}${delimiter}${process.env.PATH}`, GITHUB_STEP_SUMMARY: summary, TMPDIR: temp('drift-wf-tmp-') };
  const r = spawnSync('bash', ['--noprofile', '--norc', '-eo', 'pipefail', '-c', BLOCK], { cwd: ROOT, encoding: 'utf8', env });
  return { status: r.status, stdout: r.stdout, summary: readFileSync(summary, 'utf8') };
}

test('workflow run: exit 0 passes with no annotation and nothing in the summary', () => {
  const r = runStep(0);
  assert.equal(r.status, 0);
  assert.equal(r.stdout.includes('::error'), false);
  assert.equal(r.summary, '');
});

for (const code of [1, 2, 3, 4, 5]) {
  test(`workflow run: exit ${code} stays red with its own annotation and the message in bold in the summary`, () => {
    const own = ARMS.get(String(code));
    if (code === 3) assert.equal(own, undefined, 'exit 3 falls to the *) arm');
    else assert.notEqual(own, undefined, `the step has its own ${code}) arm`);
    const msg = armMessage(own ?? ARMS.get('*'), code);
    const r = runStep(code);
    assert.equal(r.status, code);
    assert.equal(r.stdout.split('\n').includes(`::error title=Contract drift (exit ${code})::${msg}`), true);
    assert.equal(r.summary.endsWith(`\n**${msg}**\n`), true);
  });
}

test('workflow run: exit 3 gets the generic message of the *) arm', () => {
  assert.equal(armMessage(ARMS.get('*'), 3), 'The drift check itself failed (exit 3) before a comparison; see the log.');
  assert.equal(runStep(3).stdout.includes('::error title=Contract drift (exit 3)::The drift check itself failed (exit 3)'), true);
});

test('workflow run: exit 5 says a stable release is newer than the rc pin, bytes unchanged, red until re-pinned', () => {
  const msg = armMessage(ARMS.get('5') ?? '', 5);
  for (const phrase of ['is newer than the release-candidate pin', 'contract bytes are unchanged', 'stays red until', 'pnpm contract:update']) {
    assert.equal(msg.includes(phrase), true, phrase);
  }
  const r = runStep(5);
  assert.equal(r.stdout.includes(`::error title=Contract drift (exit 5)::${msg}`), true);
  assert.equal(r.stdout.includes('The drift check itself failed'), false);
});

// Table test: each source in its own form.

/** The text of a Markdown section: from its heading line to the next heading of the same or a higher level. */
function section(text, heading) {
  const level = /^#+/.exec(heading)[0].length;
  const lines = text.split('\n');
  const start = lines.indexOf(heading);
  assert.notEqual(start, -1, `heading ${heading}`);
  let end = start + 1;
  while (end < lines.length && !(new RegExp(`^#{1,${level}} `).test(lines[end]))) end += 1;
  return lines.slice(start + 1, end).join('\n');
}
/** The codes of a prose list "<lead> 0 …, 1 …, …" up to `stop`: each number that opens an item. */
function proseCodes(prose, lead, stop) {
  const flat = prose.replace(/\s+/g, ' ');
  const from = flat.indexOf(lead);
  assert.notEqual(from, -1, lead);
  const rest = flat.slice(from + lead.length);
  const to = rest.search(stop);
  assert.notEqual(to, -1, String(stop));
  return [...rest.slice(0, to).matchAll(/(?:^ |, )(\d+) /g)].map((m) => Number(m[1]));
}

test('table: drift.mjs states exit codes 0 to 5 in its leading comment', () => {
  const lines = read('scripts/contract/drift.mjs').split('\n');
  const comment = lines.slice(0, lines.findIndex((l) => !l.startsWith('//'))).map((l) => l.replace(/^\/\/ ?/, '')).join('\n');
  // The list runs from "Exit 0" to the end of its sentence.
  assert.deepEqual(proseCodes(comment, 'Exit', /\.(?: |$)/), [0, 1, 2, 3, 4, 5]);
  assert.match(comment.replace(/\s+/g, ' '), /, 5 a stable release is newer than the rc pin\b/);
});

test('table: docs/ci.md "Contract drift" has an Exit | Meaning table with rows 0 to 5', () => {
  const lines = section(read('docs/ci.md'), '## Contract drift').split('\n');
  const head = lines.findIndex((l) => /^\| Exit \| Meaning \|$/.test(l.trim()));
  assert.notEqual(head, -1, 'the exit table');
  assert.match(lines[head + 1], /^\|-+\|-+\|$/);
  const rows = [];
  for (let i = head + 2; i < lines.length && lines[i].startsWith('|'); i += 1) rows.push(lines[i]);
  assert.deepEqual(rows.map((r) => Number(/^\| (\d+) \|/.exec(r)?.[1])), [0, 1, 2, 3, 4, 5]);
});

test('table: the README "Upstream drift alert" lists exit codes 0 to 5 and says exit 1 to 5 turn the run red', () => {
  const prose = section(read('README.md'), '### Upstream drift alert');
  const red = /Exit (\d+) to (\d+) turn the run red/;
  assert.deepEqual(proseCodes(prose, 'Exit codes:', red), [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(red.exec(prose.replace(/\s+/g, ' '))?.slice(1, 3), ['1', '5']);
});

test('table: the workflow arms are 0, 1, 2, 4 and 5 with 3 falling to *), and its header names red exits 1 to 5', () => {
  assert.deepEqual([...ARMS.keys()], ['0', '1', '2', '4', '5', '*']);
  assert.equal(ARMS.get('0'), 'exit 0');
  assert.match(BLOCK, /^echo "::error title=Contract drift \(exit \$code\)::\$msg"$/m);
  assert.match(BLOCK, /^exit "\$code"$/m);
  const lines = WORKFLOW.split('\n');
  const header = lines.slice(0, lines.findIndex((l) => !l.startsWith('#'))).join(' ').replace(/#\s?/g, '').replace(/\s+/g, ' ');
  assert.deepEqual([...new Set([...header.matchAll(/\(exit (\d+)\b/g)].map((m) => Number(m[1])))].sort(), [1, 2, 3, 4, 5]);
  assert.match(header, /check itself failed \(exit 3\)/);
  assert.match(header, /\(exit 5\)[^.]*red until re-pinned/);
});
