// The hygiene rule `security-age-exception` wired into scripts/check-hygiene.mjs (specs/003-security-age-exceptions,
// FR-007, FR-017, contracts/cli.md § check-hygiene): a fixture repository, the real script.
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

function repo({ entries = [], workspace = WORKSPACE, pkg = PACKAGE, exceptions } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'hyg-sae-'));
  const put = (p, c) => { mkdirSync(dirname(join(dir, p)), { recursive: true }); writeFileSync(join(dir, p), c); };
  execFileSync('git', ['init', '-q'], { cwd: dir, stdio: 'ignore' });
  put('pnpm-lock.yaml', LOCK);
  if (workspace !== null) put('pnpm-workspace.yaml', workspace);
  put('package.json', `${JSON.stringify(pkg, null, 2)}\n`);
  if (exceptions !== null) put('.github/security-age-exceptions.json', exceptions ?? `${JSON.stringify({ version: 1, entries }, null, 2)}\n`);
  execFileSync('git', ['add', '-A'], { cwd: dir, stdio: 'ignore' });
  return dir;
}

const ruleLines = (dir) => {
  const r = spawnSync(process.execPath, [SCRIPT, '--root', dir], { encoding: 'utf8', env: { ...process.env, HYGIENE_FORBIDDEN_NAMES: '' } });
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
