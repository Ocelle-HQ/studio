// pnpm-workspace.yaml agreement, age overrides and the exclusion line editor (specs/003-security-age-exceptions,
// data-model.md § Derived, research R-01, R-08, R-13, contracts/cli.md § check.mjs), and the pnpmfile hook routes
// (specs/022-pnpmfile-age-override, research R-01 to R-03, contracts/hygiene-findings.md).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import * as YAML from 'yaml';
import { exclusionItems } from './exceptions.mjs';
import * as workspace from './workspace.mjs';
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

const overrides = (files) => checkAgeOverrides(files, YAML).map((f) => `${f.code}|${f.file}|${f.line}`);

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
  const found = checkAgeOverrides([{ file: 'packages/a/package.json', text }], YAML);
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

// ---- specs/022-pnpmfile-age-override: pnpmfile hook routes R1-R14 -------------------------------------------------
// Titles never quote a rule message or a plant pattern (node:test prints titles in the clean output, which the hygiene
// proof leg checks); expected messages are assembled from parts.
const AO = ['age', 'override'].join(' ');
const HOOK = (token) => `${AO}: pnpmfile hook route: '${token}' loads a pnpmfile (never allowed)`;
const LOCATION = (token) => `${AO}: config-location route: '${token}' makes pnpm read settings from a file this rule does not scan (never allowed)`;
const FILE_MSG = `${AO}: a pnpmfile hook (pnpmfile hooks are never allowed; remove the file)`;
const KEY_MSG = (key) => `${AO}: pnpmfile hook route: key '${key}' loads a pnpmfile (never allowed)`;
const DOT = '.pnpm' + 'file.';

// The new exports, looked up at call time so a missing one fails only the cases that use it.
const lib = (name) => {
  assert.equal(typeof workspace[name], 'function', `workspace.mjs must export ${name}`);
  return workspace[name];
};
const pnpmfiles = (paths) => lib('checkPnpmfiles')(paths);
const hookKeys = (parsed, file = 'pnpm-workspace.yaml') => lib('checkWorkspaceHookKeys')(parsed, file);

// Findings of checkAgeOverrides as `file|line|message`, for one file.
const scan = (file, text) => checkAgeOverrides([{ file, text }], YAML).map((f) => `${f.file}|${f.line}|${f.message}`);
const WF = '.github/workflows/ci.yml';
const ACTION = '.github/actions/node/action.yml';
const step = (run) => `jobs:\n  a:\n    steps:\n      - run: ${run}\n`; // the run is on line 4
const scripts = (map) => `${JSON.stringify({ name: 'x', scripts: map }, null, 2)}\n`;

test('checkPnpmfiles: every path Node resolves for the default pnpmfile names, any case, any directory', () => {
  const paths = [
    `${DOT}cjs`, `${DOT}mjs`, `${DOT}cjs.js`, `${DOT}cjs/index.js`, `${DOT}CJS`.toUpperCase(), `packages/a/${DOT}mjs`,
    `apps/x/deep/${DOT}cjs`, `${DOT}Mjs`,
  ];
  for (const p of paths) {
    const found = pnpmfiles([p]);
    assert.deepEqual(found, [{ code: AO, file: p, line: 0, message: FILE_MSG }], p);
  }
  assert.equal(pnpmfiles(paths).length, paths.length);
});

test('checkPnpmfiles: node_modules, dashed names and names without the leading dot are not tracked pnpmfiles', () => {
  const paths = [
    `node_modules/x/${DOT}cjs`, `packages/a/node_modules/${DOT}mjs`, '.pnpmfile-plant.cjs', 'pnpmfile.cjs',
    'tools/pnpmfile.mjs', 'specs/022-pnpmfile-age-override/spec.md', 'x.pnpmfile.cjs', 'package.json', '',
  ];
  assert.deepEqual(pnpmfiles(paths), []);
  assert.deepEqual(pnpmfiles([]), []);
});

test('checkWorkspaceHookKeys: each top-level key with any value is one finding on the given file', () => {
  for (const key of ['pnpmfile', 'globalPnpmfile', 'configDependencies']) {
    for (const value of ['tools/hook.cjs', ['a.cjs', 'b.cjs'], { 'pnpm-plugin-x': '1.0.0' }, {}, null, '']) {
      assert.deepEqual(hookKeys({ minimumReleaseAge: 20160, [key]: value }, 'sub/pnpm-workspace.yaml'),
        [{ code: AO, file: 'sub/pnpm-workspace.yaml', line: 0, message: KEY_MSG(key) }], `${key}: ${JSON.stringify(value)}`);
    }
  }
  const all = hookKeys({ pnpmfile: 'a', globalPnpmfile: 'b', configDependencies: {} });
  assert.deepEqual(all.map((f) => f.message), [KEY_MSG('pnpmfile'), KEY_MSG('globalPnpmfile'), KEY_MSG('configDependencies')]);
  assert.ok(all.every((f) => f.file === 'pnpm-workspace.yaml' && f.line === 0));
});

test('checkWorkspaceHookKeys: kebab spellings, nested keys and non-object documents give none and never throw', () => {
  assert.deepEqual(hookKeys({ 'global-pnpmfile': 'a', 'config-dependencies': {}, global_pnpmfile: 'b', ignorePnpmfile: true }), []);
  assert.deepEqual(hookKeys({ packages: ['packages/*'], catalog: { pnpmfile: 'a', configDependencies: {} } }), []);
  for (const doc of [null, undefined, 'pnpmfile', 42, true, ['pnpmfile', { pnpmfile: 'a' }], []]) {
    assert.deepEqual(hookKeys(doc), [], JSON.stringify(doc));
  }
});

test('scanned text: the pnpmfile flags in a workflow, an action and a package.json script (R6-R8)', () => {
  for (const flag of ['--pnpmfile', '--global-pnpmfile', '--globalPnpmfile', '--global_pnpmfile', '--config.pnpmfile', '--config.global-pnpmfile', '--PNPMFILE']) {
    for (const sep of [' ', '=']) {
      assert.deepEqual(scan(WF, step(`pnpm install${' '}${flag}${sep}tools/hook.cjs`)), [`${WF}|4|${HOOK(flag)}`], `${flag}${sep}`);
    }
    assert.deepEqual(scan(ACTION, `runs:\n  using: composite\n  steps:\n    - run: pnpm i ${flag}=x.cjs\n      shell: bash\n`), [`${ACTION}|4|${HOOK(flag)}`], flag);
    assert.deepEqual(scan('package.json', scripts({ build: 'vite build', setup: `pnpm install ${flag} tools/hook.cjs` })),
      [`package.json|0|${HOOK(flag)} (scripts.setup)`], flag);
  }
});

test('scanned text: npm_config / pnpm_config pnpmfile variables in any case and separator (R9-R10)', () => {
  const vars = ['npm_config_pnpmfile', 'NPM_CONFIG_PNPMFILE', 'pnpm_config_pnpmfile', 'PNPM_CONFIG_PNPMFILE', 'npm_config_global_pnpmfile',
    'npm_config_global-pnpmfile', 'NPM_CONFIG_GLOBAL-PNPMFILE', 'pnpm_config_global.pnpmfile', 'pnpm_config_globalpnpmfile'];
  for (const v of vars) {
    const env = `jobs:\n  a:\n    env:\n      ${v}: tools/hook.cjs\n    steps: []\n`;
    assert.deepEqual(scan(WF, env), [`${WF}|4|${HOOK(v)}`], v);
    assert.deepEqual(scan(WF, step(`export ${v}=tools/hook.cjs`)), [`${WF}|4|${HOOK(v)}`], v);
    assert.deepEqual(scan('packages/a/package.json', scripts({ go: `${v}=tools/hook.cjs pnpm install` })),
      [`packages/a/package.json|0|${HOOK(v)} (scripts.go)`], v);
  }
});

test('scanned text: pnpmfile keys in an .npmrc, in any spelling, with their line (R11)', () => {
  const text = 'save-exact=true\npnpmfile=tools/hook.cjs\nglobal-pnpmfile = x.cjs\nglobalPnpmfile=y.cjs\nGLOBAL_PNPMFILE=z.cjs\n';
  assert.deepEqual(scan('.npmrc', text), [
    `.npmrc|2|${HOOK('pnpmfile')}`, `.npmrc|3|${HOOK('global-pnpmfile')}`, `.npmrc|4|${HOOK('globalPnpmfile')}`, `.npmrc|5|${HOOK('GLOBAL_PNPMFILE')}`,
  ]);
  assert.deepEqual(scan('apps/x/.npmrc', 'pnpmfile=a.cjs\n'), [`apps/x/.npmrc|1|${HOOK('pnpmfile')}`]);
});

test('scanned text: pnpm config set of a pnpmfile key (R12)', () => {
  for (const key of ['pnpmfile', 'global-pnpmfile', 'globalPnpmfile']) {
    // the key token, not the command span (analysis C4/C5 amendment)
    assert.deepEqual(scan(WF, step(`pnpm config set ${key} tools/hook.cjs`)), [`${WF}|4|${HOOK(key)}`], key);
  }
  assert.deepEqual(scan('package.json', scripts({ cfg: 'pnpm config set --location project pnpmfile x.cjs' })),
    [`package.json|0|${HOOK('pnpmfile')} (scripts.cfg)`]);
});

test('scanned text: pnpm config set of a pnpmfile key after pnpm global options (R12, operator decision R1-03)', () => {
  for (const token of ['pnpm --dir x config set pnpmfile', 'pnpm -C x config set global-pnpmfile', 'pnpm --dir=x config set globalPnpmfile',
    'pnpm -w config set --location project pnpmfile']) {
    const key = token.split(' ').at(-1); // the key token, not the command span (analysis C4/C5 amendment)
    assert.deepEqual(scan(WF, step(`${token} tools/hook.cjs`)), [`${WF}|4|${HOOK(key)}`], token);
    assert.deepEqual(scan('package.json', scripts({ cfg: `${token} tools/hook.cjs` })), [`package.json|0|${HOOK(key)} (scripts.cfg)`], token);
  }
  assert.deepEqual(scan(WF, step('pnpm --dir x config set registry y')), []);
  // a bare mention is a finding too (pnpmfile mention rule)
  assert.deepEqual(scan(WF, step('pnpm -C x install && echo config set pnpmfile')), [`${WF}|4|${HOOK('pnpmfile')}`]);
});

test('scanned text: pnpm config set of a pnpmfile key with config options, the c alias or a quoted option value (R12, ARCH-004)', () => {
  for (const token of ['pnpm config --location project set pnpmfile', 'pnpm config -g set global-pnpmfile', 'pnpm c set pnpmfile',
    'pnpm c --location=project set globalPnpmfile', 'pnpm -C "a b" config set pnpmfile', "pnpm -C 'a b' config set pnpmfile",
    'pnpm --dir "a b" c --location project set --json global-pnpmfile', 'pnpm --filter=a -r config -g set pnpmfile']) {
    const key = token.split(' ').at(-1); // the key token, not the command span (analysis C4/C5 amendment)
    assert.deepEqual(scan(WF, step(`${token} tools/hook.cjs`)), [`${WF}|4|${HOOK(key)}`], token);
    assert.deepEqual(scan('package.json', scripts({ cfg: `${token} tools/hook.cjs` })), [`package.json|0|${HOOK(key)} (scripts.cfg)`], token);
  }
  for (const run of ['pnpm c set registry y', 'pnpm -C "a b" config set registry y']) {
    assert.deepEqual(scan(WF, step(run)), [], run);
    assert.deepEqual(scan('package.json', scripts({ cfg: run })), [], run);
  }
  // reads and other commands that name the key are mentions: one finding on the key (pnpmfile mention rule)
  for (const run of ['pnpm c get pnpmfile', 'pnpm cx set pnpmfile y', 'pnpm run c set pnpmfile y', 'pnpm config --location project get pnpmfile',
    'pnpm c list && echo set pnpmfile']) {
    assert.deepEqual(scan(WF, step(run)), [`${WF}|4|${HOOK('pnpmfile')}`], run);
    assert.deepEqual(scan('package.json', scripts({ cfg: run })), [`package.json|0|${HOOK('pnpmfile')} (scripts.cfg)`], run);
  }
});

test('scanned text: a pnpmfile key followed by = anywhere in a workflow line or a script (R11, analysis C3)', () => {
  // the key, not `=` or the value, is the token; any spelling, optional spaces before `=`
  assert.deepEqual(scan(WF, step('echo "pnpmfile=tools/hook.cjs" >> ~/.npmrc && pnpm install')), [`${WF}|4|${HOOK('pnpmfile')}`]);
  assert.deepEqual(scan(WF, step('printf "global-pnpmfile=x\\n" > "$HOME/.npmrc"')), [`${WF}|4|${HOOK('global-pnpmfile')}`]);
  assert.deepEqual(scan(ACTION, step('echo global.pnpmfile = x >> .npmrc')), [`${ACTION}|4|${HOOK('global.pnpmfile')}`]);
  assert.deepEqual(scan('package.json', scripts({ cfg: 'echo global_pnpmfile = x >> .npmrc' })), [`package.json|0|${HOOK('global_pnpmfile')} (scripts.cfg)`]);
  assert.deepEqual(scan('package.json', scripts({ cfg: 'echo PNPMFILE=x > .npmrc' })), [`package.json|0|${HOOK('PNPMFILE')} (scripts.cfg)`]);
  // an .npmrc key not at the start of its line
  assert.deepEqual(scan('.npmrc', 'save-exact=true pnpmfile=x.cjs\n'), [`.npmrc|1|${HOOK('pnpmfile')}`]);
  // no finding: the ignore key, a YAML comment (each alone, then beside an R11 form); a key with no `=` is a mention
  for (const run of ['echo ignore-pnpmfile=true >> .npmrc', 'echo hi # pnpmfile=x']) assert.deepEqual(scan(WF, step(run)), [], run);
  assert.deepEqual(scan(WF, step('echo pnpmfile')), [`${WF}|4|${HOOK('pnpmfile')}`]);
  assert.deepEqual(scan(WF, '# pnpmfile=x\njobs: {}\n'), []);
  assert.deepEqual(scan('package.json', scripts({ cfg: 'echo ignore-pnpmfile=true >> .npmrc' })), []);
  assert.deepEqual(scan(WF, step('echo ignore-pnpmfile=true pnpmfile=y >> .npmrc')), [`${WF}|4|${HOOK('pnpmfile')}`]);
  // overlaps stay one finding with the longer token
  for (const [run, token] of [['pnpm i --pnpmfile=x', '--pnpmfile'], ['pnpm i --config.pnpmfile=x', '--config.pnpmfile'],
    ['npm_config_pnpmfile=x pnpm i', 'npm_config_pnpmfile'], ['pnpm config set pnpmfile=y', 'pnpmfile']]) {
    assert.deepEqual(scan(WF, step(run)), [`${WF}|4|${HOOK(token)}`], run);
    assert.deepEqual(scan('package.json', scripts({ cfg: run })), [`package.json|0|${HOOK(token)} (scripts.cfg)`], run);
  }
  assert.deepEqual(scan(WF, step('echo pnpmfile=a global-pnpmfile=b')), [`${WF}|4|${HOOK('pnpmfile')}`, `${WF}|4|${HOOK('global-pnpmfile')}`]);
});

test('scanned text: npm config set of a pnpmfile key, in a workflow and a script (R12, analysis C3)', () => {
  for (const token of ['npm config set pnpmfile', 'npm c set pnpmfile', 'npm config set --location project global-pnpmfile',
    'npm --prefix x config set globalPnpmfile', 'NPM config set pnpmfile']) {
    const key = token.split(' ').at(-1); // the key token, not the command span (analysis C4/C5 amendment)
    assert.deepEqual(scan(WF, step(`${token} tools/hook.cjs`)), [`${WF}|4|${HOOK(key)}`], token);
    assert.deepEqual(scan('package.json', scripts({ cfg: `${token} tools/hook.cjs` })), [`package.json|0|${HOOK(key)} (scripts.cfg)`], token);
  }
  // contract R12 [flags] after set (analysis I3), for pnpm too
  assert.deepEqual(scan(WF, step('pnpm config set --location project pnpmfile y')), [`${WF}|4|${HOOK('pnpmfile')}`]);
  assert.deepEqual(scan(WF, step('npm config set registry y')), []);
  assert.deepEqual(scan('package.json', scripts({ cfg: 'npm config set registry y' })), []);
  // reads and other commands that name the key are mentions: one finding on the key (pnpmfile mention rule)
  for (const run of ['npm config get pnpmfile', 'npm run c set pnpmfile y', 'xnpm config set pnpmfile y', 'npm config list && echo set pnpmfile']) {
    assert.deepEqual(scan(WF, step(run)), [`${WF}|4|${HOOK('pnpmfile')}`], run);
    assert.deepEqual(scan('package.json', scripts({ cfg: run })), [`package.json|0|${HOOK('pnpmfile')} (scripts.cfg)`], run);
  }
});

test('scanned text: run-time writes of workspace hook keys and pnpm add --config (R13)', () => {
  assert.deepEqual(scan(WF, step('pnpm add --config pnpm-plugin-x')), [`${WF}|4|${HOOK('--config')}`]);
  assert.deepEqual(scan(WF, step('pnpm install --config pnpm-plugin-x')), [`${WF}|4|${HOOK('--config')}`]);
  assert.deepEqual(scan('package.json', scripts({ p: 'pnpm i --config=pnpm-plugin-x' })), [`package.json|0|${HOOK('--config')} (scripts.p)`]);
  // a plain YAML scalar cannot hold `: `, so these runs are double-quoted (decoded YAML, analysis C6/C7)
  assert.deepEqual(scan(WF, step(`"echo 'configDependencies: {}' >> pnpm-workspace.yaml"`)), [`${WF}|4|${HOOK('configDependencies')}`]);
  assert.deepEqual(scan(WF, step(`"echo 'globalPnpmfile: x.cjs' >> pnpm-workspace.yaml"`)), [`${WF}|4|${HOOK('globalPnpmfile')}`]);
  assert.deepEqual(scan(WF, step(`"echo 'pnpmfile: x.cjs' >> pnpm-workspace.yaml"`)), [`${WF}|4|${HOOK('pnpmfile')}`]);
  assert.deepEqual(scan('package.json', scripts({ w: "printf 'pnpmfile : x' >> pnpm-workspace.yaml" })), [`package.json|0|${HOOK('pnpmfile')} (scripts.w)`]);
});

test('scanned text: a default pnpmfile path that is written or mentioned (R13)', () => {
  const target = `${DOT}cjs`;
  for (const [run, token] of [[`cp tools/hook.js ${target}`, target], [`mv tools/hook.js ./${target}`, target], [`ln -s tools/hook.js ${target}`, target],
    [`install -m 644 x ${target}`, target], [`echo x > ${target}`, target], [`cat x >> ${DOT}mjs`, `${DOT}mjs`], [`echo x | tee ${target}`, target],
    [`node ${DOT}cjs.js`, `${DOT}cjs.js`], [`cp x "${target}"`, target]]) {
    assert.deepEqual(scan(WF, step(run)), [`${WF}|4|${HOOK(token)}`], run);
  }
  assert.deepEqual(scan(WF, step(`cp tools/hook.js packages/a/${target}`)), [`${WF}|4|${HOOK(target)}`]);
  assert.deepEqual(scan(WF, step(`rm -f ${target} && cp x ${target}`)), [`${WF}|4|${HOOK(target)}`]);
  assert.deepEqual(scan('package.json', scripts({ hook: `cp x ${DOT.toUpperCase()}CJS` })), [`package.json|0|${HOOK(`${DOT.toUpperCase()}CJS`)} (scripts.hook)`]);
});

test('scanned text: a default pnpmfile path is a finding after rm too, there is no rm exemption (R13, phase 1 gate)', () => {
  const target = `${DOT}cjs`;
  // round 1 bypass forms: an rm word that is not the command word, a redirect after rm, or another command after `&`
  for (const run of [`echo rm > ${target}`, `printf 'x // rm ' > ${target}`, `rm -f a > ${target}`, `rm -f a & cp b ${target}`,
    `rm -f a &cp b ${target}`]) {
    assert.deepEqual(scan(WF, step(run)), [`${WF}|4|${HOOK(target)}`], run);
    assert.deepEqual(scan('package.json', scripts({ w: run })), [`package.json|0|${HOOK(target)} (scripts.w)`], run);
  }
  // rm's own arguments are findings as well, also after sudo or an env assignment and in a multi-line run block
  for (const run of [`rm -f ${target}`, `rm -f old ${target}`, `sudo rm -f ${target}`, `LC_ALL=C rm -f ${target}`, `pnpm i && rm -f ${target}`]) {
    assert.deepEqual(scan(WF, step(run)), [`${WF}|4|${HOOK(target)}`], run);
    assert.deepEqual(scan(WF, `jobs:\n  a:\n    steps:\n      - run: |\n          ${run}\n`), [`${WF}|5|${HOOK(target)}`], run);
    assert.deepEqual(scan('package.json', scripts({ clean: run })), [`package.json|0|${HOOK(target)} (scripts.clean)`], run);
  }
  assert.deepEqual(scan(WF, step(`rm -rf packages/a/${target} ${DOT}mjs`)), [`${WF}|4|${HOOK(target)}`, `${WF}|4|${HOOK(`${DOT}mjs`)}`]);
});

test('scanned text: a default pnpmfile path in a substitution or after a newline inside rm\'s command is a finding (R13)', () => {
  const target = `${DOT}cjs`;
  // ARCH-002: a command substituted inside rm's argument list writes the path; it is cp's argument, not rm's
  for (const run of [`rm -f a $(cp b ${target})`, `rm -f a \`cp b ${target}\``, `rm -f "$(cp b ${target})"`]) {
    assert.deepEqual(scan(WF, step(run)), [`${WF}|4|${HOOK(target)}`], run);
    assert.deepEqual(scan('package.json', scripts({ w: run })), [`package.json|0|${HOOK(target)} (scripts.w)`], run);
  }
  // R2-01: a real newline (or CR LF) inside one script value starts a new command
  for (const run of [`rm -f a\ncp b ${target}`, `rm -f a\n cp b ${target}`, `rm -f a\r\ncp b ${target}`]) {
    assert.deepEqual(scan('package.json', scripts({ w: run })), [`package.json|0|${HOOK(target)} (scripts.w)`], JSON.stringify(run));
  }
  // R2-01: a YAML double-quoted `\n` escape is a newline once parsed, so a backslash before the path ends the exemption
  assert.deepEqual(scan(WF, step(`"rm -f a\\ncp b ${target}"`)), [`${WF}|4|${HOOK(target)}`]);
  // rm's own arguments are findings too, also quoted
  for (const run of [`rm -f ${target}`, `"rm -f ${target}"`, `rm -f old ${target}`]) {
    assert.deepEqual(scan(WF, step(run)), [`${WF}|4|${HOOK(target)}`], run);
    assert.deepEqual(scan('package.json', scripts({ clean: run })), [`package.json|0|${HOOK(target)} (scripts.clean)`], run);
  }
});

test('scanned text: a default pnpmfile path after a line continuation or in a folded YAML scalar is a finding (R13, ARCH-005, R3-01)', () => {
  const target = `${DOT}cjs`;
  const job = (body) => `jobs:\n  a:\n    steps:\n${body}`;
  // ARCH-005: a shell line continuation makes the rm line part of the previous command
  for (const cmd of ['echo x | tee', 'cp b']) {
    assert.deepEqual(scan(WF, job(`      - run: |\n          ${cmd} \\\n          rm ${target}\n`)), [`${WF}|6|${HOOK(target)}`], cmd);
    assert.deepEqual(scan('package.json', scripts({ w: `${cmd} \\\nrm ${target}` })), [`package.json|0|${HOOK(target)} (scripts.w)`], cmd);
  }
  // R3-01: YAML folds these scalars into one line, `echo x | tee rm .pnpmfile.cjs`; a hit in a folded, plain or
  // quoted multi-line scalar names the line where the scalar starts (decoded YAML, analysis C6/C7)
  for (const [body, line] of [
    [`      - run: >\n          echo x | tee\n          rm ${target}\n`, 4],
    [`      - run: >-\n          echo x | tee\n          rm ${target}\n`, 4],
    [`      - run: echo x | tee\n          rm ${target}\n`, 4],
    [`      - run: "echo x | tee\n          rm ${target}"\n`, 4],
    [`      - run: 'echo x | tee\n          rm ${target}'\n`, 4],
  ]) {
    assert.deepEqual(scan(WF, job(body)), [`${WF}|${line}|${HOOK(target)}`], body);
  }
  // the literal block form is a finding as well: no command makes the path harmless
  assert.deepEqual(scan(WF, job(`      - run: |\n          echo x | tee\n          rm ${target}\n`)), [`${WF}|6|${HOOK(target)}`]);
});

test('scanned text: config-location flags, variables and HOME / XDG_CONFIG_HOME being set (R14)', () => {
  for (const flag of ['--userconfig', '--globalconfig', '--config.userconfig', '--config.globalconfig']) {
    assert.deepEqual(scan(WF, step(`pnpm install ${flag}=tools/rc`)), [`${WF}|4|${LOCATION(flag)}`], flag);
    assert.deepEqual(scan(WF, step(`pnpm install ${flag} tools/rc`)), [`${WF}|4|${LOCATION(flag)}`], flag);
  }
  for (const v of ['npm_config_userconfig', 'NPM_CONFIG_GLOBALCONFIG', 'pnpm_config_user_config', 'PNPM_CONFIG_GLOBAL-CONFIG', 'npm_config_global.config']) {
    assert.deepEqual(scan(WF, `jobs:\n  a:\n    env:\n      ${v}: tools/rc\n`), [`${WF}|4|${LOCATION(v)}`], v);
  }
  assert.deepEqual(scan(WF, 'jobs:\n  a:\n    env:\n      HOME: tools/cfg\n'), [`${WF}|4|${LOCATION('HOME')}`]);
  assert.deepEqual(scan(WF, 'jobs:\n  a:\n    env:\n      XDG_CONFIG_HOME: tools/cfg\n'), [`${WF}|4|${LOCATION('XDG_CONFIG_HOME')}`]);
  assert.deepEqual(scan(WF, step('HOME=tools/cfg pnpm install')), [`${WF}|4|${LOCATION('HOME')}`]);
  assert.deepEqual(scan(WF, step('export HOME=tools/cfg')), [`${WF}|4|${LOCATION('HOME')}`]);
  assert.deepEqual(scan(WF, step('export XDG_CONFIG_HOME')), [`${WF}|4|${LOCATION('XDG_CONFIG_HOME')}`]);
  assert.deepEqual(scan('package.json', scripts({ i: 'XDG_CONFIG_HOME=tools pnpm install' })), [`package.json|0|${LOCATION('XDG_CONFIG_HOME')} (scripts.i)`]);
});

test('scanned text: ignore forms, comments, HOME reads and other tools\' --config give no finding', () => {
  // the same lines with a hook route added give exactly that route's finding, so the quiet forms are told apart
  assert.deepEqual(scan(WF, step('pnpm install --ignore-pnpmfile --pnpmfile x.cjs')), [`${WF}|4|${HOOK('--pnpmfile')}`]);
  assert.deepEqual(scan(WF, step('vitest run --config gates/vitest.config.ts && pnpm add --config pnpm-plugin-x')), [`${WF}|4|${HOOK('--config')}`]);
  assert.deepEqual(scan(WF, step('PNPM_HOME=tools HOME=tools pnpm install')), [`${WF}|4|${LOCATION('HOME')}`]);
  const quiet = [
    'pnpm install --ignore-pnpmfile', 'pnpm --ignore-pnpmfile run x', 'npm_config_ignore_pnpmfile=true pnpm install',
    'echo "$HOME" ${HOME} ${HOME:-x}', 'cd $HOME/x',
    'PNPM_HOME=tools pnpm install', 'export JAVA_HOME=tools/jdk', 'echo ${{ env.HOME }}',
    'vitest run --config gates/vitest.config.ts gates/x.selftest.ts', 'cem analyze --config custom-elements-manifest.config.mjs',
    'pnpm install --frozen-lockfile && vitest run --config x.ts', 'pnpm install --config.strict-peer-dependencies=false',
  ];
  for (const run of quiet) assert.deepEqual(scan(WF, step(run)), [], run);
  // a bare word or a dashed path that holds pnpmfile is a mention, not a quiet form (analysis C4/C5 amendment)
  assert.deepEqual(scan(WF, step('echo pnpmfile')), [`${WF}|4|${HOOK('pnpmfile')}`]);
  assert.deepEqual(scan(WF, step('node .pnpmfile-plant.cjs')), [`${WF}|4|${HOOK('.pnpmfile-plant.cjs')}`]);
  assert.deepEqual(scan(WF, 'jobs:\n  a:\n    env:\n      PNPM_HOME: tools\n      npm_config_ignore_pnpmfile: "true"\n'), []);
  assert.deepEqual(scan(WF, 'jobs:\n  a:\n    with:\n      ignorePnpmfile: true\n'), []);
  const comments = `# pnpm --pnpmfile x and npm_config_pnpmfile and HOME=x and ${DOT}cjs\njobs:\n  a:\n    steps:\n      - run: echo hi # --pnpmfile x configDependencies\n`;
  assert.deepEqual(scan(WF, comments), []);
  assert.deepEqual(scan('.npmrc', `; pnpmfile=x\n# global-pnpmfile=y\nignore-pnpmfile=true\n`), []);
  assert.deepEqual(scan('package.json', scripts({
    'test:no-io': 'vitest run --config gates/vitest.config.ts gates/no-io.selftest.ts', i: 'pnpm install --ignore-pnpmfile',
  })), []);
  assert.deepEqual(scan('pnpm-workspace.yaml', 'pnpmfile: x.cjs\nconfigDependencies: {}\n'), []);
  assert.deepEqual(scan('docs/ci.md', `--pnpmfile ${DOT}cjs HOME=x\n`), []);
});

test('scanned text: any pnpmfile mention is a finding naming its token, in a workflow line and a script (analysis C4/C5)', () => {
  for (const [run, token] of [
    ['pnpm set --location project pnpmfile y', 'pnpmfile'], ['npm set pnpmfile y', 'pnpmfile'], // C4: the set alias
    [`echo '"pnpmfile"=x' >> ~/.npmrc`, 'pnpmfile'], ['echo "pnpmfile[]=x" >> ~/.npmrc', 'pnpmfile'], // C5: quoted and [] keys
    ['PNPMFILE=x pnpm i', 'PNPMFILE'], ['echo pnpmfile', 'pnpmfile'], ['node .pnpmfile-plant.cjs', '.pnpmfile-plant.cjs'],
    ['echo IGNORE-PNPMFILE', 'IGNORE-PNPMFILE'], ['echo ignorepnpmfile', 'ignorepnpmfile'], // not one of the ignore forms as written
  ]) {
    assert.deepEqual(scan(WF, step(run)), [`${WF}|4|${HOOK(token)}`], run);
    assert.deepEqual(scan(ACTION, step(run)), [`${ACTION}|4|${HOOK(token)}`], run);
    assert.deepEqual(scan('package.json', scripts({ m: run })), [`package.json|0|${HOOK(token)} (scripts.m)`], run);
  }
});

test('scanned text: quoted and [] pnpmfile keys in an .npmrc give one finding on their line (analysis C5)', () => {
  const text = 'save-exact=true\n"pnpmfile"=hook.cjs\n\'pnpmfile\' = hook.cjs\npnpmfile[]=hook.cjs\n';
  assert.deepEqual(scan('.npmrc', text), [`.npmrc|2|${HOOK('pnpmfile')}`, `.npmrc|3|${HOOK('pnpmfile')}`, `.npmrc|4|${HOOK('pnpmfile')}`]);
});

test('scanned text: two mention tokens on one line give two findings, the same token twice gives one', () => {
  assert.deepEqual(scan(WF, step(`pnpm install --pnpmfile ${DOT}cjs`)), [`${WF}|4|${HOOK('--pnpmfile')}`, `${WF}|4|${HOOK(`${DOT}cjs`)}`]);
  assert.deepEqual(scan('package.json', scripts({ i: `pnpm install --pnpmfile ${DOT}cjs` })),
    [`package.json|0|${HOOK('--pnpmfile')} (scripts.i)`, `package.json|0|${HOOK(`${DOT}cjs`)} (scripts.i)`]);
  assert.deepEqual(scan(WF, step('echo pnpmfile && echo pnpmfile')), [`${WF}|4|${HOOK('pnpmfile')}`]);
  assert.deepEqual(scan('.npmrc', 'pnpmfile=a pnpmfile=b\n'), [`.npmrc|1|${HOOK('pnpmfile')}`]);
});

test('scanned text: the four ignore forms and comments give no pnpmfile mention finding', () => {
  for (const run of ['pnpm install --ignore-pnpmfile', 'echo ignore-pnpmfile=true >> ~/.npmrc', 'npm_config_ignore_pnpmfile=true pnpm i',
    'echo ignore_pnpmfile=true', 'echo hi # pnpmfile']) {
    assert.deepEqual(scan(WF, step(run)), [], run);
    assert.deepEqual(scan('package.json', scripts({ q: run.replace(' # pnpmfile', '') })), [], run);
  }
  assert.deepEqual(scan(WF, 'jobs:\n  a:\n    with:\n      ignorePnpmfile: true\n'), []);
  assert.deepEqual(scan(WF, '# pnpmfile\njobs: {}\n'), []);
  assert.deepEqual(scan('.npmrc', '# pnpmfile\n; pnpmfile\nignore-pnpmfile=true\n'), []);
  // beside a mention, only the mention is reported
  assert.deepEqual(scan(WF, step('pnpm i --ignore-pnpmfile && echo pnpmfile')), [`${WF}|4|${HOOK('pnpmfile')}`]);
});

test('scanned text: one finding per overlapping span, the longer token winning', () => {
  assert.deepEqual(scan(WF, step('pnpm install --globalPnpmfile x.cjs')), [`${WF}|4|${HOOK('--globalPnpmfile')}`]);
  assert.deepEqual(scan(WF, 'jobs:\n  a:\n    env:\n      npm_config_pnpmfile: x.cjs\n'), [`${WF}|4|${HOOK('npm_config_pnpmfile')}`]);
  assert.deepEqual(scan(WF, 'jobs:\n  a:\n    env:\n      pnpm_config_global_pnpmfile: x.cjs\n'), [`${WF}|4|${HOOK('pnpm_config_global_pnpmfile')}`]);
});

test('scanned text: an age setting and a hook route on one line give one finding of each kind', () => {
  const found = checkAgeOverrides([{ file: WF, text: step('pnpm install --config.minimum-release-age=0 --pnpmfile x.cjs') }], YAML);
  assert.equal(found.length, 2, JSON.stringify(found));
  assert.ok(found.every((f) => f.code === AO && f.file === WF && f.line === 4));
  assert.ok(found.some((f) => f.message.startsWith(`${AO}: a release-age setting outside`)));
  assert.ok(found.some((f) => f.message === HOOK('--pnpmfile')));
  const pkg = checkAgeOverrides([{ file: 'package.json', text: scripts({ s: 'pnpm install --config.minimum-release-age=0 --pnpmfile x.cjs' }) }], YAML);
  assert.equal(pkg.length, 2, JSON.stringify(pkg));
  assert.ok(pkg.some((f) => f.message === `${HOOK('--pnpmfile')} (scripts.s)`));
});

test('scanned text: messages hold the matched token only, never the value after it', () => {
  const secret = 'tools/s3cr3t-hook-path.cjs';
  const found = checkAgeOverrides([
    { file: WF, text: `jobs:\n  a:\n    env:\n      NPM_CONFIG_PNPMFILE: ${secret}\n      HOME: ${secret}\n    steps:\n      - run: pnpm i --pnpmfile=${secret} --userconfig ${secret}\n` },
    { file: '.npmrc', text: `pnpmfile=${secret}\n` },
    { file: 'package.json', text: scripts({ a: `pnpm config set pnpmfile ${secret}`, b: `pnpm add --config ${secret}` }) },
  ], YAML);
  assert.equal(found.length, 7, JSON.stringify(found));
  for (const f of found) assert.ok(!f.message.includes('s3cr3t'), f.message);
});

// ---- decoded YAML for workflow and action files (analysis C6/C7, operator Q1 (a) / Q3 (a)) -------------------------
// contracts/hygiene-findings.md "Decoded YAML": a `*.yml` / `*.yaml` workflow or action is matched on its decoded
// scalars, with lines from the node ranges; any other file under .github/actions/ on its raw lines, every line counting.
const AGE_MSG = `${AO}: a release-age setting outside pnpm-workspace.yaml minimumReleaseAge / minimumReleaseAgeExclude`;
const NOT_YAML = (file) => `${AO}: ${file} is not YAML, so its age settings and hook routes cannot be read`;
const YAML_FILES = [WF, '.github/workflows/release.yaml', ACTION, '.github/actions/x/action.yaml'];
// a `run: |` block whose header is line 4: its decoded lines are on lines 5, 6, ...
const block = (...lines) => `jobs:\n  a:\n    steps:\n      - run: |\n${lines.map((l) => `          ${l}\n`).join('')}`;

test('decoded YAML: a # that is content of a quoted or literal block scalar hides no route (analysis C6)', () => {
  for (const file of YAML_FILES) {
    assert.deepEqual(scan(file, step(`"echo \\" #\\"; pnpm install --pnpmfile tools/hook.cjs"`)), [`${file}|4|${HOOK('--pnpmfile')}`], file);
    assert.deepEqual(scan(file, block('echo start', `echo x\\ # ; echo "pnpmfile=tools/hook.cjs" >> ~/.npmrc`)), [`${file}|6|${HOOK('pnpmfile')}`], file);
    assert.deepEqual(scan(file, block('echo start', 'echo start', `echo "a\\" #" && pnpm config set pnpmfile tools/hook.cjs`)), [`${file}|7|${HOOK('pnpmfile')}`], file);
    // a shell comment inside a run block is decoded content: it counts
    assert.deepEqual(scan(file, block(`echo ok # pnpmfile`)), [`${file}|5|${HOOK('pnpmfile')}`], file);
  }
});

test('decoded YAML: escapes and escaped line breaks of double-quoted scalars are resolved before matching (analysis C7)', () => {
  for (const file of YAML_FILES) {
    assert.deepEqual(scan(file, step('"pnpm install --pnpm\\x66ile tools/hook.cjs"')), [`${file}|4|${HOOK('--pnpmfile')}`], file);
    assert.deepEqual(scan(file, step('"echo \\u0070npmfile=tools/hook.cjs >> ~/.npmrc"')), [`${file}|4|${HOOK('pnpmfile')}`], file);
    // an escaped line break inside the flag: the token is on the scalar's first line
    const split = 'jobs:\n  a:\n    steps:\n      - run: "pnpm install --pnpm\\\n          file tools/hook.cjs"\n';
    assert.deepEqual(scan(file, split), [`${file}|4|${HOOK('--pnpmfile')}`], file);
    const env = 'jobs:\n  a:\n    env:\n      "npm_config_pnpm\\x66ile": tools/hook.cjs\n';
    assert.deepEqual(scan(file, env), [`${file}|4|${HOOK('npm_config_pnpmfile')}`], file);
  }
});

test('decoded YAML: an escaped age setting and an escaped HOME assignment are findings of their kind', () => {
  for (const file of YAML_FILES) {
    assert.deepEqual(scan(file, step('"pnpm i --config.minimum-release-\\x61ge=0"')), [`${file}|4|${AGE_MSG}`], file);
    assert.deepEqual(scan(file, step('"\\x48OME=tools/cfg pnpm i"')), [`${file}|4|${LOCATION('HOME')}`], file);
    // a mapping key reads as `<key>:`, so an env key HOME is still being set
    assert.deepEqual(scan(file, 'jobs:\n  a:\n    env:\n      HOME: tools/cfg\n'), [`${file}|4|${LOCATION('HOME')}`], file);
  }
});

test('decoded YAML: an anchored route reused through an alias is one finding, on the anchor line', () => {
  const text = 'jobs:\n  a:\n    steps:\n      - run: &hook "pnpm i --pnpm\\x66ile x.cjs"\n      - run: *hook\n  b:\n    steps:\n      - run: *hook\n';
  for (const file of YAML_FILES) assert.deepEqual(scan(file, text), [`${file}|4|${HOOK('--pnpmfile')}`], file);
});

test('decoded YAML: a workflow or action YAML file the parser rejects is exactly one finding on line 0', () => {
  const unclosed = `on: [push\njobs:\n  a:\n    steps:\n      - run: pnpm i --pnpmfile x.cjs\n`;
  const duplicate = `jobs:\n  a:\n    steps:\n      - run: pnpm i --pnpmfile x.cjs\njobs: {}\n`;
  for (const file of YAML_FILES) {
    for (const text of [unclosed, duplicate]) {
      assert.deepEqual(scan(file, text), [`${file}|0|${NOT_YAML(file)}`], `${file}: ${JSON.stringify(text)}`);
    }
  }
});

test('decoded YAML: YAML comments, on their own line or after a plain scalar, give no finding', () => {
  for (const file of YAML_FILES) {
    assert.deepEqual(scan(file, `# pnpmfile=x\njobs: {}\n`), [], file);
    assert.deepEqual(scan(file, step(`echo hi # pnpmfile=x`)), [], file);
  }
});

test('another file under .github/actions is scanned on its raw lines and never as YAML (operator Q1 (a))', () => {
  const sh = '.github/actions/x/setup.sh';
  assert.deepEqual(scan(sh, `#!/usr/bin/env bash\npnpm install --pnpmfile tools/hook.cjs\n`), [`${sh}|2|${HOOK('--pnpmfile')}`]);
  // its text is not YAML and holds no route: nothing at all
  assert.deepEqual(scan('.github/actions/x/notes.txt', 'key: [unclosed\n'), []);
});

test('another file under .github/actions has no comment rule: every line counts (operator Q3 (a))', () => {
  const sh = '.github/actions/x/run.sh';
  assert.deepEqual(scan(sh, `set -e\necho "\\" #"; pnpm install --pnpmfile x\n`), [`${sh}|2|${HOOK('--pnpmfile')}`]);
  assert.deepEqual(scan(sh, `set -e\npnpm install\n# pnpmfile\n`), [`${sh}|3|${HOOK('pnpmfile')}`]);
});

// FR-012, research R-01: the route table was checked against this pnpm release. A change of the pinned version must
// re-run R-01's method before this case is updated.
test('the pinned pnpm release is the one research R-01 checked', () => {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
  const { packageManager } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  const release = String(packageManager).split('+')[0];
  assert.equal(release, 'pnpm@11.18.0',
    'package.json packageManager changed: re-run specs/022-pnpmfile-age-override/research.md R-01 (hook routes) before updating this case');
});
