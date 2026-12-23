// The pnpm-lock.yaml reader behind lockfileClosure and validateEntries (specs/003-security-age-exceptions, review
// phase 2 round 5, R5-01): a top-level line is cut at its section name in linear time, with the same result as the
// former `line.replace(/:.*$/, '')`. That regex backtracked from every `:` when a line held a line terminator other
// than `\n` (`\r`, U+2028, U+2029), so one crafted lockfile line of 40 000 characters took seconds.
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import test from 'node:test';
import { lockfileClosure } from './exceptions.mjs';

const lock = (header = 'snapshots:', extra = '') => `lockfileVersion: '9.0'
${extra}
packages:

  fixme@1.2.5:
    resolution: {integrity: sha512-a}

  helper@3.0.1:
    resolution: {integrity: sha512-b}

${header}

  fixme@1.2.5:
    dependencies:
      helper: 3.0.1

  helper@3.0.1: {}
`;

const closure = (text) => [...lockfileClosure({ pnpmLock: text }, 'npm', 'fixme', '1.2.5')].sort();
const FULL = ['fixme@1.2.5', 'helper@3.0.1'];

// 160 000 characters: the quadratic reader needs about ten seconds per line (2.2 s at 40 000 in the review), the
// linear one a few milliseconds. The bound is generous for a slow CI runner and still far below the quadratic time.
const SIZE = 160_000;
const BOUND_MS = 1000;

for (const [name, terminator] of [['\\r', '\r'], ['U+2028', '\u2028'], ['U+2029', '\u2029']]) {
  test(`a top-level lockfile line of ${SIZE} colons ending in ${name} is read in linear time`, () => {
    const text = lock('snapshots:', `${':'.repeat(SIZE)}${terminator}\n`);
    const start = performance.now();
    const found = closure(text);
    const ms = performance.now() - start;
    assert.deepEqual(found, FULL);
    assert.ok(ms < BOUND_MS, `took ${ms.toFixed(0)} ms (bound ${BOUND_MS} ms)`);
  });
}

test('the section name is what the former /:.*$/ cut left: after the colon, before any line terminator', () => {
  // Read as `snapshots`: the plain key, a trailing comment or value, no colon at all.
  for (const header of ['snapshots:', 'snapshots: # comment', 'snapshots: {}', 'snapshots']) {
    assert.deepEqual(closure(lock(header)), FULL, JSON.stringify(header));
  }
  // Not read as `snapshots`: the regex matched only from a colon with no line terminator after it, so a CRLF header
  // stays whole and a header with a terminator between two colons is cut at the later colon.
  for (const header of ['snapshots:\r', 'snapshots:\u2028', 'snapshots:\u2029:', 'snapshots:\r:', 'snap\rshots:']) {
    assert.deepEqual(closure(lock(header)), [], JSON.stringify(header));
  }
});
