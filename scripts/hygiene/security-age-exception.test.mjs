// The hygiene rule `security-age-exception` wired into scripts/check-hygiene.mjs (specs/003-security-age-exceptions,
// FR-007, FR-017, contracts/cli.md § check-hygiene; specs/022-pnpmfile-age-override, contracts/hygiene-findings.md):
// a fixture repository, the real script.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const SCRIPT = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'check-hygiene.mjs');
const DAY = 24 * 60 * 60 * 1000;

const LOCK = `lockfileVersion: '9.0'

importers:

  .:
    devDependencies:
      fixme:
        specifier: 1.2.5
        version: 1.2.5

packages:

  fixme@1.2.5:
    resolution: {integrity: sha512-a}

snapshots:

  fixme@1.2.5: {}
`;

const WORKSPACE = 'packages:\n  - packages/*\nminimumReleaseAge: 20160\n';
const PACKAGE = { name: 'fixture', private: true, scripts: { build: 'echo build' } };

// Timestamps relative to the real clock: the script reads the clock itself, once per run.
function entry(over = {}) {
  const published = new Date(Date.now() - DAY).toISOString();
  return {
    kind: 'advisory', ecosystem: 'npm', package: 'fixme', version: '1.2.5', advisory: 'GHSA-2345-6789-cfgh',
    reason: 'Fixes a prototype pollution in fixme (fixture).', added: published.slice(0, 10), published,
    expires: new Date(Date.parse(published) + 14 * DAY).toISOString(),
    fixes: { introduced: '1.0.0', fixed: '1.2.5' },
    evidence: {
      osv_id: 'GHSA-2345-6789-cfgh', aliases: [], modified: '2026-12-17T00:00:00Z', withdrawn: null,
      affected: [{ package: { ecosystem: 'npm', name: 'fixme' }, ranges: [{ type: 'SEMVER', events: [{ introduced: '1.0.0' }, { fixed: '1.2.5' }] }] }],
    },
    ...over,
  };
}

function repo({ entries = [], workspace = WORKSPACE, pkg = PACKAGE, exceptions, extra = {} } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'hyg-sae-'));
  const put = (p, c) => { mkdirSync(dirname(join(dir, p)), { recursive: true }); writeFileSync(join(dir, p), c); };
  execFileSync('git', ['init', '-q'], { cwd: dir, stdio: 'ignore' });
  put('pnpm-lock.yaml', LOCK);
  if (workspace !== null) put('pnpm-workspace.yaml', workspace);
  put('package.json', `${JSON.stringify(pkg, null, 2)}\n`);
  if (exceptions !== null) put('.github/security-age-exceptions.json', exceptions ?? `${JSON.stringify({ version: 1, entries }, null, 2)}\n`);
  for (const [p, c] of Object.entries(extra)) put(p, c);
  execFileSync('git', ['add', '-A'], { cwd: dir, stdio: 'ignore' });
  return dir;
}

const ruleLines = (dir, env = {}) => {
  const r = spawnSync(process.execPath, [SCRIPT, '--root', dir], { encoding: 'utf8', env: { ...process.env, HYGIENE_FORBIDDEN_NAMES: '', ...env } });
  assert.doesNotMatch(r.stderr, /fail closed/, r.stderr);
  return r.stdout.split('\n').filter((l) => l.includes('[security-age-exception]'));
};

test('a defective entry is reported on the exceptions file with its id and code; a valid one and the empty file are not', () => {
  const ws = `${WORKSPACE}minimumReleaseAgeExclude:\n  - 'fixme@1.2.5'\n`;
  const bad = repo({ entries: [entry({ advisory: 'GHSA-bad' })], workspace: ws });
  const good = repo({ entries: [entry()], workspace: ws });
  const empty = repo();
  try {
    const lines = ruleLines(bad);
    assert.ok(lines.some((l) => l.startsWith('FINDING [security-age-exception] .github/security-age-exceptions.json: npm:fixme@1.2.5: advisory:')), lines.join('\n'));
    assert.deepEqual(ruleLines(good), []);
    assert.deepEqual(ruleLines(empty), []);
  } finally {
    for (const d of [bad, good, empty]) rmSync(d, { recursive: true, force: true });
  }
});

test('a missing exceptions file is malformed (fail closed)', () => {
  const dir = repo({ exceptions: null });
  try {
    assert.ok(ruleLines(dir).some((l) => /\.github\/security-age-exceptions\.json: malformed/.test(l)));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a minimumReleaseAgeExclude that disagrees with the entries is reported on pnpm-workspace.yaml', () => {
  const dir = repo({ workspace: `${WORKSPACE}minimumReleaseAgeExclude:\n  - 'other@1.0.0'\n` });
  try {
    assert.ok(ruleLines(dir).some((l) => l.startsWith('FINDING [security-age-exception] pnpm-workspace.yaml: exclusion')));
  } finally { rmSync(dir, { recursive: true, force: true }); }
  const missing = repo({ entries: [entry()] });
  try {
    assert.ok(ruleLines(missing).some((l) => l.startsWith('FINDING [security-age-exception] pnpm-workspace.yaml: npm:fixme: exclusion')));
  } finally { rmSync(missing, { recursive: true, force: true }); }
});

test('an age override in a package.json script or minimumReleaseAge other than 20160 is reported', () => {
  const dir = repo({ pkg: { ...PACKAGE, scripts: { build: 'pnpm install --config.minimum-release-age=0' } } });
  try {
    assert.ok(ruleLines(dir).some((l) => l.startsWith('FINDING [security-age-exception] package.json: age override')));
  } finally { rmSync(dir, { recursive: true, force: true }); }
  const lowered = repo({ workspace: WORKSPACE.replace('20160', '1440') });
  try {
    assert.ok(ruleLines(lowered).some((l) => l.startsWith('FINDING [security-age-exception] pnpm-workspace.yaml: age override')));
  } finally { rmSync(lowered, { recursive: true, force: true }); }
});

test('the invalid-entry hygiene plant: its generator command makes the rule print the literal pattern, no expired', () => {
  // research R-06 § Plants, deviation Q8: the plant generator writes a run-time semver@7.8.5 entry; with
  // --advisory GHSA-bad only the advisory id is wrong. The real lockfile, the real clock.
  const root = resolve(dirname(SCRIPT), '..');
  const pattern = '[security-age-exception] .github/security-age-exceptions.json: npm:semver@7.8.5: advisory';
  const plants = JSON.parse(readFileSync(join(root, 'gates/plants/hygiene/plant.json'), 'utf8'));
  const plant = plants.find((p) => p.expectFailPattern === pattern);
  assert.ok(plant, 'no hygiene plant with the invalid-entry pattern');
  const dir = repo({ workspace: `${WORKSPACE}minimumReleaseAgeExclude:\n  - 'semver@7.8.5'\n` });
  try {
    copyFileSync(join(root, 'pnpm-lock.yaml'), join(dir, 'pnpm-lock.yaml'));
    mkdirSync(join(dir, 'scripts/supply-chain/fixtures'), { recursive: true });
    for (const f of ['scripts/supply-chain/plant-entry.mjs', 'scripts/supply-chain/fixtures/semver-evidence.json']) {
      copyFileSync(join(root, f), join(dir, f));
    }
    // the generator without --advisory: a valid entry, no finding of the rule
    execFileSync(process.execPath, ['scripts/supply-chain/plant-entry.mjs'], { cwd: dir, stdio: 'ignore' });
    execFileSync('git', ['add', '-A'], { cwd: dir, stdio: 'ignore' });
    assert.deepEqual(ruleLines(dir), []);
    // the plant's own generator command
    execFileSync('sh', ['-c', plant.overlays[0].generator], { cwd: dir, stdio: 'ignore' });
    const lines = ruleLines(dir);
    assert.ok(lines.some((l) => l.includes(pattern)), lines.join('\n'));
    assert.ok(!lines.some((l) => l.includes(': expired')), lines.join('\n'));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// Landing round 4 (L-01): main's #55 hands configFindings the whole `yaml` module. The rule must still run on the
// merged code, and it reads pnpm-workspace.yaml as the lockfile rule reads pnpm-lock.yaml: `<<` merge keys resolved
// as pnpm's reader resolves them, so an exclusion or an age value hidden behind a merge key is checked like a written one.
test('an age override in pnpm-workspace.yaml is reported, not a fail closed, on the merged hygiene API', () => {
  const dir = repo({ workspace: WORKSPACE.replace('20160', '0') });
  try {
    const lines = ruleLines(dir);
    assert.ok(lines.some((l) => l === 'FINDING [security-age-exception] pnpm-workspace.yaml: age override: minimumReleaseAge is 0, not 20160'), lines.join('\n'));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('an exclusion or an age value behind a << merge key is checked like a written one', () => {
  const hidden = repo({ workspace: `${WORKSPACE}<<: {minimumReleaseAgeExclude: ['other@1.0.0']}\n` });
  const lowered = repo({ workspace: 'packages:\n  - packages/*\n<<: {minimumReleaseAge: 0}\n' });
  try {
    const lines = ruleLines(hidden);
    assert.ok(lines.some((l) => l.startsWith("FINDING [security-age-exception] pnpm-workspace.yaml: exclusion: item 'other@1.0.0' matches no npm entry")), lines.join('\n'));
    const low = ruleLines(lowered);
    assert.ok(low.some((l) => l.includes('pnpm-workspace.yaml: age override: minimumReleaseAge is 0, not 20160')), low.join('\n'));
  } finally {
    for (const d of [hidden, lowered]) rmSync(d, { recursive: true, force: true });
  }
});

test('a pnpm-workspace.yaml that is not YAML is a finding of the rule, not a fail closed', () => {
  const dir = repo({ workspace: 'packages: [\n' });
  try {
    const lines = ruleLines(dir);
    assert.ok(lines.some((l) => l.includes('pnpm-workspace.yaml: age override: pnpm-workspace.yaml is not YAML')), lines.join('\n'));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// Review round 5 (R5-02): an empty or comment-only pnpm-workspace.yaml is valid YAML that parses to null. It removes the
// 14-day floor, so the agreement runs on it as on a missing file: only a parse failure skips it (that one is reported).
test('an empty, comment-only or missing pnpm-workspace.yaml is an age override (minimumReleaseAge missing)', () => {
  const expected = 'FINDING [security-age-exception] pnpm-workspace.yaml: age override: minimumReleaseAge is undefined, not 20160';
  for (const workspace of ['', '\n', '# minimumReleaseAge: 20160\n', '---\n# only a comment\n', null]) {
    const dir = repo({ workspace });
    try {
      const lines = ruleLines(dir);
      assert.ok(lines.includes(expected), `${JSON.stringify(workspace)}\n${lines.join('\n')}`);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }
});

// ---- specs/022-pnpmfile-age-override: pnpmfile hook routes through the real script ---------------------------------
// Titles never quote a rule message or a plant pattern (the hygiene proof leg checks the clean output); expected lines
// are assembled from parts.
const RULE = `FINDING [security-age-exception]`;
const AO = ['age', 'override'].join(' ');
const DOT = '.pnpm' + 'file.';
const fileLine = (path) => `${RULE} ${path}: ${AO}: a pnpmfile hook (pnpmfile hooks are never allowed; remove the file)`;
const keyLine = (path, key) => `${RULE} ${path}: ${AO}: pnpmfile hook route: key '${key}' loads a pnpmfile (never allowed)`;
const HOOK_SRC = "module.exports = { hooks: { updateConfig: (config) => ({ ...config, minimumReleaseAge: 0 }) } };\n";
const withRepo = (opts, fn) => {
  const dir = repo(opts);
  try { return fn(dir); } finally { rmSync(dir, { recursive: true, force: true }); }
};

test('a tracked root pnpmfile that lowers the release age is one finding on its path (SC-002)', () => {
  withRepo({ extra: { [`${DOT}cjs`]: HOOK_SRC } }, (dir) => {
    assert.deepEqual(ruleLines(dir), [fileLine(`${DOT}cjs`)]);
  });
});

test('a tracked ESM pnpmfile in a package directory is one finding on its path, whatever it holds', () => {
  withRepo({ extra: { [`packages/a/${DOT}mjs`]: 'export const hooks = {};\n', 'packages/a/package.json': '{"name":"a","private":true}\n' } }, (dir) => {
    assert.deepEqual(ruleLines(dir), [fileLine(`packages/a/${DOT}mjs`)]);
  });
});

test('Node-resolved pnpmfile paths are tracked pnpmfiles; dashed names and undotted names are not', () => {
  const extra = { [`${DOT}cjs.js`]: HOOK_SRC, [`tools/${DOT}cjs/index.js`]: HOOK_SRC, '.pnpmfile-plant.cjs': HOOK_SRC, 'pnpmfile.cjs': HOOK_SRC };
  withRepo({ extra }, (dir) => {
    assert.deepEqual(ruleLines(dir).sort(), [fileLine(`${DOT}cjs.js`), fileLine(`tools/${DOT}cjs/index.js`)].sort());
  });
});

test('each hook key of the root workspace file is one finding naming the key', () => {
  for (const [key, value] of [['pnpmfile', 'tools/hook.cjs'], ['pnpmfile', '\n  - a.cjs\n  - b.cjs'], ['pnpmfile', ''], ['globalPnpmfile', 'x.cjs'], ['configDependencies', '{}'],
    ['configDependencies', '\n  pnpm-plugin-x: 1.0.0+sha512-a']]) {
    withRepo({ workspace: `${WORKSPACE}${key}: ${value}\n`.replace(': \n', ':\n') }, (dir) => {
      assert.deepEqual(ruleLines(dir), [keyLine('pnpm-workspace.yaml', key)], `${key}: ${JSON.stringify(value)}`);
    });
  }
  withRepo({ workspace: `${WORKSPACE}pnpmfile: a.cjs\nglobalPnpmfile: b.cjs\nconfigDependencies: {}\n` }, (dir) => {
    assert.deepEqual(ruleLines(dir).sort(), ['pnpmfile', 'globalPnpmfile', 'configDependencies'].map((k) => keyLine('pnpm-workspace.yaml', k)).sort());
  });
});

test('a hook key behind a << merge key is checked like a written one', () => {
  withRepo({ workspace: `${WORKSPACE}<<: {configDependencies: {}}\n` }, (dir) => {
    assert.deepEqual(ruleLines(dir), [keyLine('pnpm-workspace.yaml', 'configDependencies')]);
  });
});

test('a nested tracked workspace file: its hook keys are findings on its path, and one that cannot be parsed fails closed as a finding', () => {
  const nested = 'packages/sub/pnpm-workspace.yaml';
  withRepo({ extra: { [nested]: 'packages:\n  - x/*\nglobalPnpmfile: hook.cjs\n' } }, (dir) => {
    assert.deepEqual(ruleLines(dir), [keyLine(nested, 'globalPnpmfile')]);
  });
  withRepo({ extra: { [nested]: 'packages: [\n' } }, (dir) => {
    assert.deepEqual(ruleLines(dir), [`${RULE} ${nested}: ${AO}: ${nested} is not YAML, so its hook keys cannot be read`]);
  });
  // a nested file is checked for the hook keys only, and node_modules is never read
  withRepo({ extra: { [nested]: 'packages:\n  - x/*\n', 'node_modules/x/pnpm-workspace.yaml': 'pnpmfile: a.cjs\n' } }, (dir) => {
    execFileSync('git', ['add', '-f', 'node_modules/x/pnpm-workspace.yaml'], { cwd: dir, stdio: 'ignore' });
    assert.deepEqual(ruleLines(dir), []);
  });
});

test('a missing, empty or comments-only root workspace keeps exactly its existing finding next to a pnpmfile one (FR-011)', () => {
  const missing = `${RULE} pnpm-workspace.yaml: ${AO}: minimumReleaseAge is undefined, not 20160`;
  for (const workspace of ['', '# pnpmfile: x\n', null]) {
    withRepo({ workspace, extra: { [`${DOT}cjs`]: HOOK_SRC } }, (dir) => {
      assert.deepEqual(ruleLines(dir).sort(), [missing, fileLine(`${DOT}cjs`)].sort(), JSON.stringify(workspace));
    });
  }
  for (const workspace of ['- pnpmfile\n', 'pnpmfile\n']) {
    withRepo({ workspace, extra: { [`${DOT}cjs`]: HOOK_SRC } }, (dir) => {
      const lines = ruleLines(dir);
      assert.ok(lines.includes(fileLine(`${DOT}cjs`)), lines.join('\n'));
      assert.ok(!lines.some((l) => l.includes('key ')), lines.join('\n'));
    });
  }
});

test('no exceptions-file entry and no environment variable silences a pnpmfile finding (FR-007)', () => {
  const ws = `${WORKSPACE}minimumReleaseAgeExclude:\n  - 'fixme@1.2.5'\n`;
  const env = {
    HYGIENE_ALLOW_PNPMFILE: '1', SECURITY_AGE_EXCEPTION: 'off', PNPMFILE: 'allowed', ALLOW_AGE_OVERRIDE: 'true', CI: 'true',
    npm_config_ignore_pnpmfile: 'true', HYGIENE_SKIP: 'security-age-exception',
  };
  withRepo({ entries: [entry()], workspace: ws, extra: { [`${DOT}cjs`]: HOOK_SRC } }, (dir) => {
    assert.deepEqual(ruleLines(dir, env), [fileLine(`${DOT}cjs`)]);
  });
  const allowance = { ...entry(), kind: 'pnpmfile', package: `${DOT}cjs` };
  withRepo({ entries: [entry(), allowance], workspace: `${ws}pnpmfile: tools/hook.cjs\n`, extra: { [`${DOT}cjs`]: HOOK_SRC } }, (dir) => {
    const lines = ruleLines(dir, env);
    assert.ok(lines.includes(fileLine(`${DOT}cjs`)), lines.join('\n'));
    assert.ok(lines.includes(keyLine('pnpm-workspace.yaml', 'pnpmfile')), lines.join('\n'));
  });
});

test('a today-like tree that turns hooks off passes; a hook flag or an rm clean-up next to it is one finding on its script', () => {
  const quiet = { ...PACKAGE, scripts: { build: 'echo build', i: 'pnpm install --ignore-pnpmfile', 'test:x': 'vitest run --config gates/vitest.config.ts' } };
  withRepo({ pkg: quiet }, (dir) => assert.deepEqual(ruleLines(dir), []));
  withRepo({ pkg: { ...quiet, scripts: { ...quiet.scripts, p: 'pnpm install --pnpmfile tools/hook.cjs' } } }, (dir) => {
    assert.deepEqual(ruleLines(dir), [`${RULE} package.json: ${AO}: pnpmfile hook route: '--pnpmfile' loads a pnpmfile (never allowed) (scripts.p)`]);
  });
  // no rm exemption (phase 1 gate amendment): an rm clean-up of a default pnpmfile is an R13 finding
  withRepo({ pkg: { ...quiet, scripts: { ...quiet.scripts, clean: `rm -f ${DOT}cjs` } } }, (dir) => {
    assert.deepEqual(ruleLines(dir), [`${RULE} package.json: ${AO}: pnpmfile hook route: '${DOT}cjs' loads a pnpmfile (never allowed) (scripts.clean)`]);
  });
});

// Analysis C6/C7 (contracts/hygiene-findings.md "Decoded YAML"): a tracked workflow is matched on its decoded YAML,
// so one the parser rejects is a finding of the rule on its path, not a fail closed.
test('a tracked workflow that the YAML parser rejects is one finding of the rule on its path', () => {
  const wf = '.github/workflows/ci.yml';
  withRepo({ extra: { [wf]: 'on: [push\njobs:\n  a:\n    runs-on: ubuntu-latest\n' } }, (dir) => {
    assert.deepEqual(ruleLines(dir), [`${RULE} ${wf}: ${AO}: ${wf} is not YAML, so its age settings and hook routes cannot be read`]);
  });
});
