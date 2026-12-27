// pnpm-workspace.yaml agreement, age overrides and the exclusion line editor (specs/003-security-age-exceptions,
// data-model.md § Derived, research R-01, R-08, R-13, contracts/cli.md § check.mjs).
import assert from 'node:assert/strict';
import test from 'node:test';
import { exclusionItems } from './exceptions.mjs';
import { EditRefusal, checkAgeOverrides, checkWorkspaceAgreement, editExclusions, splitExclusionItem } from './workspace.mjs';

const entry = (pkg, version, over = {}) => ({ kind: 'advisory', ecosystem: 'npm', package: pkg, version, ...over });
const agree = (ws, entries) => checkWorkspaceAgreement({ minimumReleaseAge: 20160, ...ws }, entries).map((f) => f.code);

test('derived items: one name@a||b per npm package, versions in semver order, cargo left out', () => {
  const items = exclusionItems([
    entry('pkg', '1.10.0'), entry('pkg', '1.9.0', { kind: 'linked' }), entry('@scope/x', '1.0.0'),
    entry('crate', '1.0.0', { ecosystem: 'cargo' }),
  ]);
  assert.deepEqual([...items].sort(), ['@scope/x@1.0.0', 'pkg@1.9.0||1.10.0']);
  assert.deepEqual(exclusionItems([]), []);
});

test('items split on the first @ after a scope, as pnpm 11.18.0 does (R-01)', () => {
  assert.deepEqual(splitExclusionItem('@scope/x@1.0.0||1.0.1'), { name: '@scope/x', versions: ['1.0.0', '1.0.1'] });
  assert.deepEqual(splitExclusionItem('pkg@1.2.3'), { name: 'pkg', versions: ['1.2.3'] });
  assert.deepEqual(splitExclusionItem('pkg'), { name: 'pkg', versions: null });
  assert.deepEqual(splitExclusionItem('@scope/x'), { name: '@scope/x', versions: null });
});

test('no entries and no exclusion key, or an empty list, agree', () => {
  assert.deepEqual(agree({}, []), []);
  assert.deepEqual(agree({ minimumReleaseAgeExclude: [] }, []), []);
  assert.deepEqual(agree({}, [entry('crate', '1.0.0', { ecosystem: 'cargo' })]), []);
});

test('the exact derived items agree, in any item order', () => {
  const entries = [entry('fixme', '1.2.5'), entry('@scope/x', '2.0.1'), entry('fixme', '1.2.10', { kind: 'linked' })];
  assert.deepEqual(agree({ minimumReleaseAgeExclude: ['@scope/x@2.0.1', 'fixme@1.2.5||1.2.10'] }, entries), []);
});

test('exclusion: an npm package with entries and no item', () => {
  assert.deepEqual(agree({}, [entry('fixme', '1.2.5')]), ['exclusion']);
  assert.deepEqual(agree({ minimumReleaseAgeExclude: [] }, [entry('fixme', '1.2.5')]), ['exclusion']);
});

test('exclusion: a bare name, a wildcard, a range, an unmatched package or a different version set', () => {
  const entries = [entry('fixme', '1.2.5')];
  for (const item of ['fixme', 'fix*@1.2.5', 'fixme@^1.2.5', 'fixme@1.2.6', 'fixme@1.2.5||1.2.6']) {
    assert.ok(agree({ minimumReleaseAgeExclude: [item] }, entries).includes('exclusion'), item);
  }
  assert.ok(agree({ minimumReleaseAgeExclude: ['fixme@1.2.5', 'other@1.0.0'] }, entries).includes('exclusion'));
  assert.ok(agree({ minimumReleaseAgeExclude: ['other@1.0.0'] }, []).includes('exclusion'));
  assert.ok(agree({ minimumReleaseAgeExclude: [42] }, []).includes('exclusion'));
  assert.ok(agree({ minimumReleaseAgeExclude: 'fixme@1.2.5' }, entries).includes('exclusion'));
});

test('exclusion: one package split over two items (pnpm first match wins)', () => {
  const entries = [entry('fixme', '1.2.5'), entry('fixme', '1.2.6')];
  assert.ok(agree({ minimumReleaseAgeExclude: ['fixme@1.2.5', 'fixme@1.2.6'] }, entries).includes('exclusion'));
});

test('exclusion: versions out of semver order are not the derived item', () => {
  const entries = [entry('fixme', '1.9.0'), entry('fixme', '1.10.0')];
  assert.ok(agree({ minimumReleaseAgeExclude: ['fixme@1.10.0||1.9.0'] }, entries).includes('exclusion'));
});

test('age override: minimumReleaseAge other than 20160, or absent', () => {
  assert.deepEqual(checkWorkspaceAgreement({ minimumReleaseAge: 1440 }, []).map((f) => f.code), ['age override']);
  assert.deepEqual(checkWorkspaceAgreement({}, []).map((f) => f.code), ['age override']);
  assert.deepEqual(checkWorkspaceAgreement({ minimumReleaseAge: '20160' }, []).map((f) => f.code), ['age override']);
});

const overrides = (files) => checkAgeOverrides(files).map((f) => `${f.code}|${f.file}|${f.line}`);

test('age override: an environment variable in a workflow (R-13)', () => {
  const text = 'name: ci\non: push\njobs:\n  a:\n    env:\n      pnpm_config_minimum_release_age: "0"\n    steps: []\n';
  assert.deepEqual(overrides([{ file: '.github/workflows/ci.yml', text }]), ['age override|.github/workflows/ci.yml|6']);
  const exclude = 'jobs:\n  a:\n    env:\n      NPM_CONFIG_MINIMUM_RELEASE_AGE_EXCLUDE: fixme\n';
  assert.deepEqual(overrides([{ file: '.github/workflows/other.yaml', text: exclude }]), ['age override|.github/workflows/other.yaml|4']);
});

test('age override: a --config flag in a composite action (R-13)', () => {
  const text = 'runs:\n  using: composite\n  steps:\n    - run: pnpm install --frozen-lockfile --config.minimum-release-age=0\n      shell: bash\n';
  assert.deepEqual(overrides([{ file: '.github/actions/node/action.yml', text }]), ['age override|.github/actions/node/action.yml|4']);
});

test('age override: a --config flag in a package.json script (R-13)', () => {
  const text = `${JSON.stringify({ name: 'x', scripts: { build: 'vite build', setup: 'pnpm install --config.minimum-release-age=0' } }, null, 2)}\n`;
  const found = checkAgeOverrides([{ file: 'packages/a/package.json', text }]);
  assert.deepEqual(found.map((f) => `${f.code}|${f.file}`), ['age override|packages/a/package.json']);
  assert.match(found[0].message, /scripts\.setup/);
});

test('age override: an .npmrc key (R-13)', () => {
  assert.deepEqual(overrides([{ file: '.npmrc', text: 'save-exact=true\nminimum-release-age=0\n' }]), ['age override|.npmrc|2']);
  assert.deepEqual(overrides([{ file: 'apps/x/.npmrc', text: 'minimumReleaseAge=0\n' }]), ['age override|apps/x/.npmrc|1']);
});

test('age override: comments and text outside the scanned places pass (R-13)', () => {
  const comments = '# The lockfile and the 14-day minimumReleaseAge in pnpm-workspace.yaml apply as written.\njobs:\n  a:\n    steps:\n      - run: echo hi # minimum-release-age is pnpm-workspace.yaml only\n';
  assert.deepEqual(overrides([{ file: '.github/workflows/ci.yml', text: comments }]), []);
  assert.deepEqual(overrides([{ file: '.npmrc', text: '; minimum-release-age is set in pnpm-workspace.yaml\n# so is minimumReleaseAge\n' }]), []);
  const pkg = JSON.stringify({ name: 'x', description: 'mentions minimumReleaseAge', scripts: { build: 'vite build' } });
  assert.deepEqual(overrides([{ file: 'package.json', text: pkg }]), []);
  assert.deepEqual(overrides([{ file: 'pnpm-workspace.yaml', text: 'minimumReleaseAge: 20160\n' }]), []);
});

const WS = `packages:
  - packages/*
# Supply-chain age gate (#4).
minimumReleaseAge: 20160
`;
const WS_TAIL = `${WS}# trailing comment
other: true
`;

test('editExclusions inserts the block after minimumReleaseAge when absent', () => {
  assert.equal(editExclusions(WS, ['fixme@1.2.5']), `${WS}minimumReleaseAgeExclude:\n  - 'fixme@1.2.5'\n`);
  assert.equal(editExclusions(WS_TAIL, ['a@1.0.0', '@s/b@2.0.0||2.0.1']),
    `${WS}minimumReleaseAgeExclude:\n  - 'a@1.0.0'\n  - '@s/b@2.0.0||2.0.1'\n# trailing comment\nother: true\n`);
});

test('editExclusions replaces the items of an existing block, the rest byte-identical', () => {
  const before = `${WS}minimumReleaseAgeExclude:\n  - 'fixme@1.2.5'\n# trailing comment\nother: true\n`;
  assert.equal(editExclusions(before, ['fixme@1.2.5||1.2.6']), `${WS}minimumReleaseAgeExclude:\n  - 'fixme@1.2.5||1.2.6'\n# trailing comment\nother: true\n`);
});

test('editExclusions removes the block when no npm entries remain', () => {
  const before = `${WS}minimumReleaseAgeExclude:\n  - 'fixme@1.2.5'\n# trailing comment\nother: true\n`;
  assert.equal(editExclusions(before, []), WS_TAIL);
  assert.equal(editExclusions(WS, []), WS);
});

test('editExclusions refuses (exit 1) any other shape of pnpm-workspace.yaml', () => {
  const refuses = (text) => assert.throws(() => editExclusions(text, ['fixme@1.2.5']), (e) => e instanceof EditRefusal && e.exitCode === 1, text);
  refuses('packages:\n  - packages/*\n');
  refuses(`${WS}minimumReleaseAgeExclude: []\n`);
  refuses(`minimumReleaseAgeExclude:\n  - 'fixme@1.2.5'\n${WS}`);
  refuses(`${WS}minimumReleaseAgeExclude:\n  - fixme@1.2.5\n`);
  refuses(`${WS}minimumReleaseAgeExclude:\n  - 'fixme@1.2.5'\nminimumReleaseAgeExclude:\n  - 'x@1.0.0'\n`);
  refuses(`${WS}minimumReleaseAge: 20160\n`);
  refuses(WS.replace('20160', '1440'));
});
