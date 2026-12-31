// The triage record's optional followed_up field (FR-028, data-model "Triage record addition", analysis C1): the
// triage status.sh accepts a record without it and one with a valid list of <feature-dir>/phase-<N> values (and
// reports the list), and rejects a malformed value. Each case runs the canonical status.sh on a temporary fixture
// repository whose latest triage record is written here. Fixture paths are built from segments.
// Run: node --test tooling/speckit/test/triage-status.test.mjs
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const SCRIPTS = ['tooling', 'speckit', 'extensions', 'triage', 'scripts'].join('/');
const temps = [];
after(() => temps.forEach((d) => rmSync(d, { recursive: true, force: true })));

function git(cwd, ...args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', env: { ...process.env, GIT_CONFIG_NOSYSTEM: '1' } });
}

function parsed(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// A repository holding the triage scripts and one triage record with the given followed_up line (or none).
function status(followed) {
  const d = mkdtempSync(join(tmpdir(), 'triage-'));
  temps.push(d);
  git(d, 'init', '-q', '-b', 'main');
  mkdirSync(join(d, SCRIPTS), { recursive: true });
  for (const f of ['status.sh', 'common.sh']) cpSync(join(root, SCRIPTS, f), join(d, SCRIPTS, f));
  const line = followed === undefined ? '' : `followed_up: ${followed}\n`;
  mkdirSync(join(d, 'triage'));
  writeFileSync(join(d, 'triage', '004-fix.md'), `---\ntriage: 004\nissues: [9]\ndecision: none\nclass: -\nareas: []\n${line}status: approved\nspec_prompt: "-"\n---\n# Triage 004\n`);
  const r = spawnSync('bash', [join(d, SCRIPTS, 'status.sh')], { cwd: d, encoding: 'utf8' });
  return { status: r.status, out: parsed(r.stdout), text: r.stdout + r.stderr };
}

test('a record without followed_up is accepted and reports an empty list', () => {
  const r = status(undefined);
  assert.equal(r.status, 0, r.text);
  assert.equal(r.out?.ok, true, r.text);
  assert.deepEqual(r.out?.followed_up, [], r.text);
});

test('a record with a valid followed_up list is accepted and reports the list', () => {
  for (const [value, list] of [
    ['[001-stack-specialist-implementers/phase-2]', ['001-stack-specialist-implementers/phase-2']],
    ['[001-a/phase-2, 0012-b-c/phase-10]', ['001-a/phase-2', '0012-b-c/phase-10']],
    ['[]', []],
    // The same syntax landing-record write reads (R1-04): surrounding quotes are stripped, an empty value is no list.
    ['"[001-a/phase-2]"', ['001-a/phase-2']],
    ['"[]"', []],
    ['', []],
  ]) {
    const r = status(value);
    assert.equal(r.status, 0, `${value}: ${r.text}`);
    assert.equal(r.out?.ok, true, `${value}: ${r.text}`);
    assert.deepEqual(r.out?.followed_up, list, `${value}: ${r.text}`);
  }
});

test('a malformed followed_up value is rejected with the problem named', () => {
  for (const value of [
    '001-a/phase-2',
    '[001-a/phase-x]',
    '[specs/001-a/phase-2]',
    '[../001-a/phase-2]',
    '[001-a/phase-2',
    '[001-a/phase-2,,]',
    '[1-a/phase-2]',
    '[001-A/phase-2]',
    '[001-a/phase-02x]',
    '[001-a]',
    '"001-a/phase-2"',
  ]) {
    const r = status(value);
    assert.equal(r.status, 1, `${value}: ${r.text}`);
    assert.equal(r.out?.ok, false, `${value}: ${r.text}`);
    assert.ok((r.out?.problems ?? []).some((x) => x.includes('followed_up')), `${value}: ${r.text}`);
  }
});
