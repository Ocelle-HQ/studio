// Semver precedence, exactness, OSV event order and the requirement matcher (specs/003-security-age-exceptions,
// data-model.md Entry.version, research R-02, R-09, R-12).
import assert from 'node:assert/strict';
import test from 'node:test';
import { compareSemver, isExactVersion, parseSemver, rangeIntervals, satisfies, sortEvents } from './exceptions.mjs';

test('SemVer 2.0 precedence orders pre-releases below their release (semver.org example)', () => {
  const ordered = ['1.0.0-alpha', '1.0.0-alpha.1', '1.0.0-alpha.beta', '1.0.0-beta', '1.0.0-beta.2', '1.0.0-beta.11',
    '1.0.0-rc.1', '1.0.0', '1.0.1', '1.1.0', '2.0.0', '10.0.0'];
  for (let i = 0; i < ordered.length - 1; i += 1) {
    assert.equal(compareSemver(ordered[i], ordered[i + 1]), -1, `${ordered[i]} < ${ordered[i + 1]}`);
    assert.equal(compareSemver(ordered[i + 1], ordered[i]), 1, `${ordered[i + 1]} > ${ordered[i]}`);
  }
  const shuffled = [...ordered].reverse();
  assert.deepEqual(shuffled.sort(compareSemver), ordered);
});

test('numeric pre-release identifiers compare numerically and below alphanumeric ones', () => {
  assert.equal(compareSemver('1.0.0-2', '1.0.0-10'), -1);
  assert.equal(compareSemver('1.0.0-1', '1.0.0-a'), -1);
  assert.equal(compareSemver('1.9.0', '1.10.0'), -1);
});

test('build metadata is ignored for precedence', () => {
  assert.equal(compareSemver('1.0.0+a', '1.0.0+b'), 0);
  assert.equal(compareSemver('1.0.0-rc.1+x', '1.0.0-rc.1'), 0);
  assert.equal(compareSemver('1.2.3', '1.2.3'), 0);
});

test('parseSemver splits an exact version and refuses anything else', () => {
  assert.deepEqual(parseSemver('1.2.3-rc.1+b.5'), { major: 1, minor: 2, patch: 3, prerelease: ['rc', '1'], build: ['b', '5'] });
  assert.equal(parseSemver('1.2'), null);
});

test('isExactVersion accepts one exact semver version only (semver.valid without coercion)', () => {
  for (const v of ['1.2.3', '0.0.0', '1.2.3-rc.1+b.5', '10.20.30-alpha-1']) assert.equal(isExactVersion(v), true, v);
  for (const v of ['v1.2.3', '=1.2.3', '1.2', '^1.2.3', '~1.2.3', '1.2.3 || 1.2.4', '1.2.3||1.2.4', 'latest', '01.2.3',
    ' 1.2.3', '1.2.3 ', '*', '1.x', '1.2.3-01', '1.2.3-a..b', '', 12, null]) {
    assert.equal(isExactVersion(v), false, JSON.stringify(v));
  }
});

test('OSV events sort by semver order, introduced "0" lowest, introduced first at one version (R-02)', () => {
  assert.deepEqual(sortEvents([{ fixed: '2.0.5' }, { introduced: '2.0.0' }, { fixed: '1.0.1' }, { introduced: '0' }]),
    [{ introduced: '0' }, { fixed: '1.0.1' }, { introduced: '2.0.0' }, { fixed: '2.0.5' }]);
  assert.deepEqual(sortEvents([{ fixed: '1.0.0' }, { introduced: '1.0.0' }]), [{ introduced: '1.0.0' }, { fixed: '1.0.0' }]);
  assert.deepEqual(sortEvents([{ last_affected: '1.10.0' }, { introduced: '1.9.0' }]), [{ introduced: '1.9.0' }, { last_affected: '1.10.0' }]);
});

test('sortEvents does not reorder its input in place', () => {
  const events = [{ fixed: '1.0.1' }, { introduced: '0' }];
  sortEvents(events);
  assert.deepEqual(events, [{ fixed: '1.0.1' }, { introduced: '0' }]);
});

test('rangeIntervals builds intervals from sorted events, never listed order', () => {
  assert.deepEqual(rangeIntervals([{ introduced: '0' }, { introduced: '2.0.0' }, { fixed: '1.0.1' }, { fixed: '2.0.5' }]),
    [{ introduced: '0', fixed: '1.0.1' }, { introduced: '2.0.0', fixed: '2.0.5' }]);
  assert.deepEqual(rangeIntervals([{ introduced: '1.0.0' }, { last_affected: '1.2.4' }]), [{ introduced: '1.0.0', last_affected: '1.2.4' }]);
  assert.deepEqual(rangeIntervals([{ introduced: '1.0.0' }]), [{ introduced: '1.0.0' }]);
});

const npm = (v, r) => satisfies(v, r, 'npm');
const cargo = (v, r) => satisfies(v, r, 'cargo');

test('npm caret ranges (R-12)', () => {
  assert.equal(npm('1.2.3', '^1.2.3'), true);
  assert.equal(npm('1.9.9', '^1.2.3'), true);
  assert.equal(npm('2.0.0', '^1.2.3'), false);
  assert.equal(npm('1.2.2', '^1.2.3'), false);
  assert.equal(npm('0.2.9', '^0.2.3'), true);
  assert.equal(npm('0.3.0', '^0.2.3'), false);
  assert.equal(npm('0.0.3', '^0.0.3'), true);
  assert.equal(npm('0.0.4', '^0.0.3'), false);
});

test('npm tilde, x-ranges and stars (R-12)', () => {
  assert.equal(npm('1.2.9', '~1.2.3'), true);
  assert.equal(npm('1.3.0', '~1.2.3'), false);
  assert.equal(npm('1.2.0', '~1.2'), true);
  assert.equal(npm('1.3.0', '~1.2'), false);
  assert.equal(npm('1.9.0', '1.x'), true);
  assert.equal(npm('2.0.0', '1.x'), false);
  assert.equal(npm('1.2.7', '1.2.x'), true);
  assert.equal(npm('1.3.0', '1.2.x'), false);
  assert.equal(npm('9.9.9', '*'), true);
  assert.equal(npm('9.9.9', ''), true);
});

test('npm hyphen ranges, comparators, exact versions and || (R-12)', () => {
  assert.equal(npm('2.3.4', '1.2.3 - 2.3.4'), true);
  assert.equal(npm('2.3.5', '1.2.3 - 2.3.4'), false);
  assert.equal(npm('1.2.2', '1.2.3 - 2.3.4'), false);
  assert.equal(npm('2.3.9', '1.2 - 2.3'), true);
  assert.equal(npm('2.4.0', '1.2 - 2.3'), false);
  assert.equal(npm('1.5.0', '>=1.2.3 <2.0.0'), true);
  assert.equal(npm('2.0.0', '>=1.2.3 <2.0.0'), false);
  assert.equal(npm('0.9.0', '<1.0.0 || >=2.0.0'), true);
  assert.equal(npm('1.5.0', '<1.0.0 || >=2.0.0'), false);
  assert.equal(npm('2.0.0', '<1.0.0 || >=2.0.0'), true);
  assert.equal(npm('1.2.3', '1.2.3'), true);
  assert.equal(npm('1.2.4', '1.2.3'), false);
  assert.equal(npm('1.2.3', '=1.2.3'), true);
  assert.equal(npm('1.3.0', '>1.2'), true);
  assert.equal(npm('1.2.9', '>1.2'), false);
});

test('npm ranges admit a pre-release only on a comparator tuple with a pre-release', () => {
  assert.equal(npm('1.3.0-beta', '^1.2.3'), false);
  assert.equal(npm('1.2.3-beta.2', '^1.2.3-beta.1'), true);
  assert.equal(npm('1.2.4-beta.2', '^1.2.3-beta.1'), false);
});

test('Cargo requirements: caret default, ~, =, comparators, comma lists, * (R-12)', () => {
  assert.equal(cargo('1.9.0', '1.2.3'), true);
  assert.equal(cargo('2.0.0', '1.2.3'), false);
  assert.equal(cargo('1.2.2', '1.2.3'), false);
  assert.equal(cargo('0.4.9', '^0.4'), true);
  assert.equal(cargo('0.5.0', '^0.4'), false);
  assert.equal(cargo('0.0.3', '0.0.3'), true);
  assert.equal(cargo('0.0.4', '0.0.3'), false);
  assert.equal(cargo('1.2.9', '~1.2.3'), true);
  assert.equal(cargo('1.3.0', '~1.2.3'), false);
  assert.equal(cargo('1.2.3', '=1.2.3'), true);
  assert.equal(cargo('1.2.4', '=1.2.3'), false);
  assert.equal(cargo('1.4.9', '>=1.0, <1.5'), true);
  assert.equal(cargo('1.5.0', '>=1.0, <1.5'), false);
  assert.equal(cargo('1.9.9', '<2'), true);
  assert.equal(cargo('2.0.0', '<2'), false);
  assert.equal(cargo('7.0.0', '*'), true);
  assert.equal(cargo('1.9.0', '1.*'), true);
  assert.equal(cargo('2.0.0', '1.*'), false);
});

test('an unsupported requirement fails closed (R-12)', () => {
  for (const r of ['npm:other@^1.0.0', 'https://example.test/x.tgz', 'git+https://example.test/x.git', 'latest',
    'workspace:*', 'file:../x', 'github:owner/repo']) {
    assert.throws(() => npm('1.0.0', r), /unsupported requirement/, r);
  }
  for (const r of ['abc', '1.2.3 || 1.2.4', '>=1.0 <2.0 junk']) assert.throws(() => cargo('1.0.0', r), /unsupported requirement/, r);
});
