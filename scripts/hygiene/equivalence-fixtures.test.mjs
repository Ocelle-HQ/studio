// Fixture equivalence (specs/028-hygiene-leg-cpu, plan D4 and D6, FR-004, FR-005, FR-008): the scanner of this checkout
// gives, on fixtures built at run time, exactly the output recorded from the baseline scanner in
// fixtures/equivalence-expected.json, in process (scanText with every option set, the contract gate's default options
// among them) and through the CLI in every mode. Every spawn runs at the fixture root with relative arguments and an
// explicit environment (plan D8), so the parent's HYGIENE_* values never reach it. Test titles avoid the bracketed rule
// ids.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir, userInfo } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { buildFixtures, extractRules, FIXTURE_DATES, FORBIDDEN_NAME, PRIVATE_REPO } from './equivalence-fixtures.mjs';
import { forbiddenNames, scanText } from './rules.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..', '..');
const SCANNER = join(ROOT, 'scripts', 'check-hygiene.mjs');
const EXPECTED_PATH = join(HERE, 'fixtures', 'equivalence-expected.json');
const raw = readFileSync(EXPECTED_PATH, 'utf8');
const expected = JSON.parse(raw);
const work = mkdtempSync(join(tmpdir(), 'equivalence-fixtures-'));
after(() => rmSync(work, { recursive: true, force: true }));
const built = buildFixtures(join(work, 'trees'));
const gitGlobal = join(work, 'gitconfig');
writeFileSync(gitGlobal, '');

const env = (caseEnv) => ({
  PATH: process.env.PATH ?? '',
  HOME: process.env.HOME ?? '',
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_CONFIG_GLOBAL: gitGlobal,
  HYGIENE_FORBIDDEN_NAMES: caseEnv.HYGIENE_FORBIDDEN_NAMES ?? '',
  HYGIENE_PRIVATE_REPOS: caseEnv.HYGIENE_PRIVATE_REPOS ?? '',
});
const usernames = () => {
  let name = '';
  try { name = userInfo().username; } catch { name = ''; }
  return forbiddenNames(name);
};
const key = (c) => `${c.fixture} ${c.mode}`;
const YEAR_MS = 365.25 * 24 * 3600 * 1000;

test('the expected file names the baseline revision and scanner blobs of evidence/baseline.json', () => {
  const baseline = JSON.parse(readFileSync(join(ROOT, 'specs', '028-hygiene-leg-cpu', 'evidence', 'baseline.json'), 'utf8'));
  assert.match(expected.baseline.revision, /^[0-9a-f]{40}$/);
  assert.equal(expected.baseline.revision, baseline.revision);
  assert.deepEqual(expected.baseline.scanner, baseline.scanner);
});

test('every fixture case of the builder is in the expected file, and only those', () => {
  assert.deepEqual(built.cli.map(key).sort(), expected.cli.map(key).sort());
  assert.deepEqual(built.inProcess.map((p) => `${p.fixture} ${JSON.stringify(p.options)}`).sort(),
    expected.in_process.map((p) => `${p.fixture} ${JSON.stringify(p.options)}`).sort());
  assert.ok(built.inProcess.some((p) => JSON.stringify(p.options) === '{}'), 'the default options, as the contract gate calls scanText');
});

test('in process, scanText gives the recorded findings for every fixture file and option set', () => {
  const byKey = new Map(expected.in_process.map((p) => [`${p.fixture} ${JSON.stringify(p.options)}`, p.findings]));
  for (const p of built.inProcess) {
    const k = `${p.fixture} ${JSON.stringify(p.options)}`;
    assert.deepEqual(scanText(p.file, p.text, p.options), byKey.get(k), k);
  }
});

test('through the CLI, every mode gives the recorded stdout and exit status', () => {
  const byKey = new Map(expected.cli.map((c) => [key(c), c]));
  for (const c of built.cli) {
    const want = byKey.get(key(c));
    assert.deepEqual(c.argv, want.argv, key(c));
    // the explicit environment of plan D8, plus the story runner's missing-module hook (NODE_OPTIONS), which writes
    // only to its own log files
    const r = spawnSync(process.execPath, [SCANNER, ...c.argv], {
      cwd: join(work, 'trees', c.fixture),
      env: { ...env(c.env), NODE_OPTIONS: process.env.NODE_OPTIONS, STORY_MISSING_LOG: process.env.STORY_MISSING_LOG, STORY_MODULE_LOG: process.env.STORY_MODULE_LOG },
      encoding: 'utf8',
      maxBuffer: 1 << 26,
    });
    assert.equal(r.status, want.exit, `${key(c)}: exit status`);
    assert.equal(r.stdout, want.stdout, `${key(c)}: stdout`);
  }
});

test('the expected file holds every rule id the scanner can emit', () => {
  const seen = new Set();
  for (const c of expected.cli) for (const m of c.stdout.matchAll(/^FINDING \[([a-z0-9-]+)\]/gm)) seen.add(m[1]);
  for (const p of expected.in_process) for (const f of p.findings) seen.add(f.rule);
  const rules = [...new Set(extractRules(join(ROOT, 'scripts')).map((r) => r.rule))];
  assert.ok(rules.length >= 40, 'the rule extraction reads the scanner modules');
  assert.deepEqual(rules.filter((r) => !seen.has(r)), []);
});

test('the expected file holds no machine path, drive letter or OS username', () => {
  const home = '/' + 'home' + '/';
  const users = '/' + 'Users' + '/';
  for (const bad of [home, users, '/' + 'tmp/', '/' + 'var/' + 'folders/', '/' + 'root/', work, tmpdir()]) {
    assert.equal(raw.includes(bad), false, `the expected file holds ${JSON.stringify(bad.slice(0, 6))}`);
  }
  assert.doesNotMatch(raw, /\b[A-Za-z]:\\\\/, 'no drive letter');
  for (const n of usernames()) assert.equal(raw.toLowerCase().includes(n), false, 'the expected file holds the OS username');
});

test('no fixture text holds a word the OS username rule would flag', () => {
  const names = usernames();
  for (const p of built.inProcess.filter((x) => JSON.stringify(x.options) === '{}')) {
    const hits = scanText(p.file, p.text, { names, skipPaths: true }).filter((f) => f.rule === 'os-username');
    assert.deepEqual(hits, [], `${p.fixture} holds a word that the OS username of this run would flag; rename it in equivalence-fixtures.mjs`);
  }
});

test('the fixtures hold one forbidden name and one private repository value, and exception dates far from today', () => {
  const text = built.inProcess.map((p) => p.text).join('\n');
  assert.ok(text.includes(FORBIDDEN_NAME) && text.includes(PRIVATE_REPO));
  const file = JSON.parse(readFileSync(join(work, 'trees', 'main', '.github', 'security-age-exceptions.json'), 'utf8'));
  const dates = file.entries.flatMap((e) => Object.values(e)).filter((v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v));
  assert.deepEqual([...dates].sort(), [...FIXTURE_DATES].sort());
  for (const d of dates) assert.ok(Math.abs(Date.parse(d) - Date.now()) >= 50 * YEAR_MS, `${d} is less than 50 years from today`);
});
