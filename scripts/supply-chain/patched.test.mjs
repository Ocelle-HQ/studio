// The patched-version rule and the `fixes` interval check (spec Context "Patched version", research R-02, R-03,
// data-model.md Advisory entry.fixes).
import assert from 'node:assert/strict';
import test from 'node:test';
import { fixesDefect, patchedDefect } from './exceptions.mjs';

const block = (events, extra = {}, type = 'SEMVER') => ({ package: { ecosystem: 'npm', name: 'p' }, ranges: [{ type, events }], ...extra });

// The three affected blocks OSV records for semver in GHSA-c2qf-rxjj-qqgw (one per major line).
const SEMVER_AFFECTED = [
  block([{ introduced: '7.0.0' }, { fixed: '7.5.2' }]),
  block([{ introduced: '6.0.0' }, { fixed: '6.3.1' }]),
  block([{ introduced: '2.0.0-alpha' }, { fixed: '5.7.2' }]),
];

test('a version equal to a fix, or later and unaffected, is patched', () => {
  const affected = [block([{ introduced: '1.0.0' }, { fixed: '1.2.5' }])];
  assert.equal(patchedDefect('1.2.5', affected), null);
  assert.equal(patchedDefect('1.2.6', affected), null);
});

test('an affected version, or one below every range with no fix behind it, is not a fix', () => {
  const affected = [block([{ introduced: '1.0.0' }, { fixed: '1.2.5' }])];
  assert.equal(patchedDefect('1.2.4', affected), 'not a fix');
  assert.equal(patchedDefect('1.0.0', affected), 'not a fix');
  assert.equal(patchedDefect('0.9.0', affected), 'not a fix');
});

test('introduced "0" opens the range at the lowest version', () => {
  const affected = [block([{ introduced: '0' }, { fixed: '1.0.1' }])];
  assert.equal(patchedDefect('1.0.1', affected), null);
  assert.equal(patchedDefect('1.0.0', affected), 'not a fix');
  assert.equal(patchedDefect('0.0.1', affected), 'not a fix');
});

test('multi-event ranges are read in sorted order, never listed order (R-02)', () => {
  const affected = [block([{ introduced: '0' }, { introduced: '2.0.0' }, { fixed: '1.0.1' }, { fixed: '2.0.5' }])];
  assert.equal(patchedDefect('2.0.3', affected), 'not a fix');
  assert.equal(patchedDefect('1.0.0', affected), 'not a fix');
  assert.equal(patchedDefect('1.5.0', affected), null);
  assert.equal(patchedDefect('2.0.5', affected), null);
});

test('unsorted events in one range are sorted before they are read', () => {
  const affected = [block([{ fixed: '1.2.5' }, { introduced: '1.0.0' }])];
  assert.equal(patchedDefect('1.2.4', affected), 'not a fix');
  assert.equal(patchedDefect('1.2.5', affected), null);
});

test('every block of the package counts (multi-block)', () => {
  assert.equal(patchedDefect('7.8.5', SEMVER_AFFECTED), null);
  assert.equal(patchedDefect('7.5.2', SEMVER_AFFECTED), null);
  assert.equal(patchedDefect('7.5.1', SEMVER_AFFECTED), 'not a fix');
  assert.equal(patchedDefect('6.3.0', SEMVER_AFFECTED), 'not a fix');
  assert.equal(patchedDefect('6.3.1', SEMVER_AFFECTED), null);
  assert.equal(patchedDefect('5.7.1', SEMVER_AFFECTED), 'not a fix');
  assert.equal(patchedDefect('2.0.0-beta', SEMVER_AFFECTED), 'not a fix');
});

test('last_affected closes its interval inclusively, and a fix must lie strictly above it', () => {
  const affected = [block([{ introduced: '1.0.0' }, { last_affected: '1.2.4' }])];
  assert.equal(patchedDefect('1.2.4', affected), 'not a fix');
  assert.equal(patchedDefect('1.2.5', affected), null);
});

test('a range with neither fixed nor last_affected affects every later version', () => {
  const affected = [block([{ introduced: '1.0.0' }])];
  assert.equal(patchedDefect('2.0.0', affected), 'not a fix');
  assert.equal(patchedDefect('99.0.0', affected), 'not a fix');
});

test('a listed affected version is not a fix even outside every range', () => {
  const affected = [block([{ introduced: '1.0.0' }, { fixed: '1.2.5' }], { versions: ['1.3.0'] })];
  assert.equal(patchedDefect('1.3.0', affected), 'not a fix');
  assert.equal(patchedDefect('1.3.1', affected), null);
});

test('ECOSYSTEM ranges use semver order like SEMVER ranges', () => {
  const affected = [block([{ introduced: '0' }, { fixed: '0.4.2' }], {}, 'ECOSYSTEM')];
  assert.equal(patchedDefect('0.4.2', affected), null);
  assert.equal(patchedDefect('0.4.1', affected), 'not a fix');
});

test('a GIT range or a limit event fails closed as unsupported range', () => {
  const git = [block([{ introduced: '1.0.0' }, { fixed: '1.2.5' }]), block([{ introduced: 'abc123' }, { fixed: 'def456' }], {}, 'GIT')];
  assert.equal(patchedDefect('1.2.5', git), 'unsupported range');
  const limit = [block([{ introduced: '1.0.0' }, { fixed: '1.2.5' }, { limit: '2.0.0' }])];
  assert.equal(patchedDefect('1.2.5', limit), 'unsupported range');
});

test('fixes: an evidence interval whose fix is at or below the version passes', () => {
  assert.equal(fixesDefect({ introduced: '7.0.0', fixed: '7.5.2' }, '7.8.5', SEMVER_AFFECTED), null);
  assert.equal(fixesDefect({ introduced: '7.0.0', fixed: '7.5.2' }, '7.5.2', SEMVER_AFFECTED), null);
});

test('fixes: an interval not in the evidence is a mismatch', () => {
  assert.equal(fixesDefect({ introduced: '7.0.0', fixed: '7.5.3' }, '7.8.5', SEMVER_AFFECTED), 'fixes mismatch');
  assert.equal(fixesDefect({ introduced: '7.1.0', fixed: '7.5.2' }, '7.8.5', SEMVER_AFFECTED), 'fixes mismatch');
  assert.equal(fixesDefect({ introduced: '7.0.0', last_affected: '7.5.2' }, '7.8.5', SEMVER_AFFECTED), 'fixes mismatch');
});

test('fixes: an evidence interval that does not patch the version is a mismatch', () => {
  assert.equal(fixesDefect({ introduced: '7.0.0', fixed: '7.5.2' }, '7.5.1', SEMVER_AFFECTED), 'fixes mismatch');
  const lastAffected = [block([{ introduced: '1.0.0' }, { last_affected: '1.2.4' }])];
  assert.equal(fixesDefect({ introduced: '1.0.0', last_affected: '1.2.4' }, '1.2.4', lastAffected), 'fixes mismatch');
  assert.equal(fixesDefect({ introduced: '1.0.0', last_affected: '1.2.4' }, '1.2.5', lastAffected), null);
});

test('fixes: the interval is built from the sorted events of the evidence', () => {
  const unsorted = [block([{ fixed: '1.0.1' }, { introduced: '0' }])];
  assert.equal(fixesDefect({ introduced: '0', fixed: '1.0.1' }, '1.0.1', unsorted), null);
  const multi = [block([{ introduced: '0' }, { introduced: '2.0.0' }, { fixed: '1.0.1' }, { fixed: '2.0.5' }])];
  assert.equal(fixesDefect({ introduced: '2.0.0', fixed: '2.0.5' }, '2.0.5', multi), null);
  assert.equal(fixesDefect({ introduced: '0', fixed: '2.0.5' }, '2.0.5', multi), 'fixes mismatch');
});
