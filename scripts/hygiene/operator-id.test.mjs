// The operator-id exception of the former-organisation rule (specs/011-hygiene-operator-id-exception): the bare
// organisation name, which is also the operator's id, passes in markdown flow records and governance approvals files
// in the repository scan only; every other path, every other scan mode and every reference form stays a finding.
// The id is assembled at run time from fragments, so this file passes the gate it tests. Test titles avoid the
// bracketed rule ids, which the plants look for in the planted output.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
// A namespace import: a named import of an export that does not exist yet would fail the whole file at load time.
import * as rules from './rules.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const SCRIPT = resolve(HERE, '..', 'check-hygiene.mjs');
const PLANTS = resolve(HERE, '..', '..', 'gates/plants/hygiene/plant.json');

// ---- the id, from fragments

const PARTS = ['moes', 'media'];
const ID = PARTS.join('-');
const UPPER = ID.toUpperCase();
const MIXED = PARTS.map((p) => p[0].toUpperCase() + p.slice(1)).join('-');
const CASES = [ID, UPPER, MIXED];
// Stricter than the rule's own pattern: any occurrence of the id, in any case, anywhere.
const ANY_ID = new RegExp(PARTS.join('-'), 'i');
const OLD_REPO = ['spec', 'kitty', 'mission', 'ui'].join('-');

const RULE = 'private-repo-ref';
/** What the repository scan of git-listed paths passes (after the change). */
const repoScan = (file, text, extra = {}) => rules.scanText(file, text, { ...extra, operatorRecords: true });
/** What `--record` passes: no option. */
const plainScan = (file, text, extra = {}) => rules.scanText(file, text, extra);
const ownerFindings = (findings) => findings.filter((f) => f.rule === RULE);
const ruleIds = (findings) => findings.map((f) => f.rule);

const approvalsRow = (op, note) => `| spec | 2026-12-21 | ${op} | ${note} |`;
const approvalsDoc = (id) => [
  '# Approvals',
  '',
  '| Gate | Date | Operator | Note |',
  '|---|---|---|---|',
  approvalsRow(`human:${id}`, 'approved'),
  approvalsRow(`human:${id}`, `scope widened by ${id}`),
  approvalsRow(`human:${id}`, `answer relayed from ${id} by the orchestrator`),
  '',
].join('\n');

// ---- allowed paths and positions

const ALLOWED = {
  'triage/011-x.md': (id) => `---\ndecided_by: "human:${id}"\nstatus: approved\n---\n\n# Triage\n\nThe operator ${id} chose to allow it.\n`,
  'specs/011-x/approvals.md': approvalsDoc,
  'ops/002-y/approvals.md': approvalsDoc,
  'specs/011-x/spec.md': (id) => `# Spec\n\nRelayed from ${id} (the operator).\n`,
  'specs/011-x/plan.md': (id) => `# Plan\n\nThe operator ${id} amended the scope.\n`,
  'ops/002-y/op.md': (id) => `---\naccountable: "human:${id}"\n---\n\n# Op\n`,
  'specs/011-x/reviews/phase-1/round-1.md': (id) => `---\nreviewer: "human:${id}"\n---\n\nReviewed by ${id}.\n`,
  'specs/011-x/reviews/phase-1/round-1-fixes.md': (id) => `# Fixes\n\nAs ${id} asked, the finding is fixed.\n`,
  'specs/011-x/reviews/phase-1/operator-accepted.md': (id) => `---\naccepted_by: "human:${id}"\n---\n\nAccepted.\n`,
  'ops/002-y/reviews/phase-1/operator-accepted.md': (id) => `---\naccepted_by: "human:${id}"\n---\n\nAccepted.\n`,
  'specs/011-x/reviews/squad/round-1/refute.md': (id) => `# Refute\n\nThe operator (${id}) decided the fork.\n`,
  'specs/011-x/reviews/spec/check-1.md': (id) => `# Check 1\n\nOperator: \`${id}\`.\n`,
  'specs/011-x/checklists/requirements.md': (id) => `# Requirements\n\n- [x] Approved by "${id}"\n`,
  'docs/governance/scorecard-approvals.md': approvalsDoc,
};

test('the bare id passes in every allowed record path, in every letter case, with LF and CRLF', () => {
  for (const [file, doc] of Object.entries(ALLOWED)) {
    for (const id of CASES) {
      const text = doc(id);
      assert.ok(ANY_ID.test(text), `${file}: the fixture carries the id`);
      assert.deepEqual(ownerFindings(repoScan(file, text)), [], `${file} (${id === ID ? 'lower' : id === UPPER ? 'upper' : 'mixed'})`);
      assert.deepEqual(ownerFindings(repoScan(file, text.replace(/\n/g, '\r\n'))), [], `${file} CRLF`);
    }
  }
});

test('a multi-row approvals table with the id in every operator cell and in a note passes', () => {
  for (const file of ['specs/011-x/approvals.md', 'ops/002-y/approvals.md', 'docs/governance/scorecard-approvals.md']) {
    const text = [
      '| Gate | Date | Operator | Note |',
      '|---|---|---|---|',
      ...['triage', 'spec', 'plan', 'tasks', 'phase-1', 'land'].map((g) => `| ${g} | 2026-12-21 | human:${ID} | ok |`),
      approvalsRow(`human:${MIXED}`, `relayed: ${ID} widened the scope`),
    ].join('\n');
    assert.deepEqual(ownerFindings(repoScan(file, text)), [], file);
  }
});

// One case per bare neighbour: before (line start, space, quotes, pipe, paren, backtick, human:) and after (line end,
// space, quotes, pipe, paren, comma, semicolon, backtick, a dot or colon not followed by a letter or digit).
const BARE = (id) => [
  id,
  `${id} decided`,
  `decided by ${id}`,
  `the operator ${id} decided`,
  `"${id}"`,
  `'${id}'`,
  `| ${id} |`,
  `|${id}|`,
  `(${id})`,
  `\`${id}\``,
  `human:${id}`,
  `${id}, then`,
  `${id}; then`,
  `approved by ${id}.`,
  `approved by ${id}. Next`,
  `${id}: x`,
  `approved by ${id}:`,
];

test('every listed bare neighbour of the id passes in an allowed record', () => {
  for (const file of ['specs/011-x/spec.md', 'triage/011-x.md', 'docs/governance/scorecard-approvals.md']) {
    for (const id of CASES) {
      for (const line of BARE(id)) assert.deepEqual(ownerFindings(repoScan(file, line)), [], `${file}: ${line.replace(ANY_ID, '<id>')}`);
    }
  }
});

// ---- excluded paths

const EXCLUDED = [
  'README.md', 'docs/x.md', 'scripts/x.mjs', '.github/workflows/x.yml', 'packages/x/a.ts', 'apps/x/a.ts', 'vendor/x.md',
  'plant.txt',
  'specs/011-x/contracts/x.md', 'ops/002-y/plants/x.md', 'specs/011-x/fixtures/a.md',
  'specs/011-x/reviews/phase-1/lens-security.json', 'specs/011-x/reviews/phase-1/tdd-check.json', 'specs/011-x/data.yaml',
  'specs/011-x/x.mjs', 'specs/011-x/x.sh', 'specs/011-x/x.txt', 'specs/011-x/reviews/phase-1/base.sha',
  'ops/README.md', 'triage/README.md', 'triage/notes.md', 'triage/sub/001-x.md', 'specs/x.md', 'specs/README.md',
  'Specs/011-x/spec.md', 'specs/011-x/spec.MD', 'xspecs/011-x/spec.md', 'docs/specs/011-x/spec.md', 'specs/1-x/spec.md',
  'specs/001_X/spec.md', 'triage/011-x.markdown', './specs/011-x/spec.md',
  'docs/governance/scorecard.md', 'docs/governance/x-approvals.json', 'docs/governance/sub/x-approvals.md',
  'docs/governance/Scorecard-approvals.md', 'docs/governance/-approvals.md', 'docs/governance/scorecard-approvals.MD',
  'docs/Governance/scorecard-approvals.md', 'docs/governance/scorecard-approvals.md.bak',
  './docs/governance/scorecard-approvals.md',
];

test('the bare id stays a finding on every excluded and near-miss path', () => {
  for (const file of EXCLUDED) {
    for (const line of [`operator ${ID}`, `decided_by: "human:${ID}"`, approvalsRow(`human:${ID}`, 'ok')]) {
      assert.equal(ownerFindings(repoScan(file, line)).length, 1, file);
    }
  }
});

// ---- scan mode

test('without the repository-scan option an allowed record path is held to the full rule', () => {
  for (const file of ['specs/011-x/approvals.md', 'docs/governance/scorecard-approvals.md']) {
    assert.equal(ownerFindings(plainScan(file, approvalsRow(`human:${ID}`, 'ok'))).length, 1, file);
    assert.equal(ownerFindings(rules.scanText(file, approvalsRow(`human:${ID}`, 'ok'), { strictCi: true })).length, 1, file);
  }
});

function repo(files) {
  const dir = mkdtempSync(join(tmpdir(), 'hyg-op-'));
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_')));
  execFileSync('git', ['init', '-q'], { cwd: dir, env, stdio: 'ignore' });
  mkdirSync(join(dir, 'gates/plants'), { recursive: true });
  for (const [p, c] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, p)), { recursive: true });
    writeFileSync(join(dir, p), c);
  }
  execFileSync('git', ['add', '-A'], { cwd: dir, env, stdio: 'ignore' });
  return dir;
}
const runScript = (dir, ...args) => spawnSync('node', [SCRIPT, '--root', dir, ...args], { encoding: 'utf8' });
const ownerLines = (stdout, file) => stdout.split('\n').filter((l) => l.includes(`[${RULE}] ${file}:`));

test('end to end: the repository scan applies the exception, a record pass of the same file does not', () => {
  const row = `${approvalsRow(`human:${ID}`, 'ok')}\n`;
  const dir = repo({ 'specs/011-x/approvals.md': row, 'docs/governance/scorecard-approvals.md': row });
  try {
    // A throwaway repository always exits 1 on its unrelated lockfile, vendor and workflow findings: assert on stdout.
    const scan = runScript(dir);
    assert.match(scan.stdout, /hygiene: \d+ finding\(s\)/);
    assert.deepEqual(ownerLines(scan.stdout, 'specs/011-x/approvals.md'), []);
    assert.deepEqual(ownerLines(scan.stdout, 'docs/governance/scorecard-approvals.md'), []);
    const record = runScript(dir, '--record', 'specs/011-x/approvals.md');
    assert.equal(ownerLines(record.stdout, 'specs/011-x/approvals.md').length, 1, 'only the record pass reports the file');
    assert.deepEqual(ownerLines(record.stdout, 'docs/governance/scorecard-approvals.md'), []);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// ---- reference forms

const REFERENCES = (id) => [
  `moved to ${id}/name`,
  `see github.com/${id}`,
  `see https://github.com/${id}/x`,
  `remote git@github.com:${id}/x`,
  `site ${id}.github.io`,
  `branch ${id}:main`,
  `escaped \\${id}`,
  `search org:${id}`,
  `search user:${id}`,
  `https://github.com/search?q=org:${id}+x`,
  `api ?owner=${id}&repo=x`,
  `encoded ${id}&#47;x`,
  `encoded ${id}%2Fx`,
  `json ${id}\\/x`,
  `mail ${id}${'@'}users.noreply.github.com`,
  `link https://example.com/a(${id})`,
  `tab\t${id} here`,
  `bold **${id}**`,
  `bracket [${id}]`,
  approvalsRow(`human:${id}`, `moved to ${id}/name`),
  `${id} and ${id}/x`,
  `cased Human:${id}`,
  `cased HUMAN:${id}`,
];

test('every reference form stays a finding in an allowed record, also next to a bare operator cell', () => {
  for (const file of ['specs/011-x/approvals.md', 'triage/011-x.md', 'ops/002-y/reviews/phase-1/round-1.md']) {
    for (const id of CASES) {
      for (const line of REFERENCES(id)) {
        assert.equal(ownerFindings(repoScan(file, line)).length, 1, `${file}: ${line.replace(new RegExp(ANY_ID.source, 'gi'), '<id>')}`);
      }
    }
  }
});

test('a reference form in a governance approvals row is a finding', () => {
  const file = 'docs/governance/scorecard-approvals.md';
  for (const note of [`moved to ${ID}/name`, `see https://github.com/${ID}/x`]) {
    assert.equal(ownerFindings(repoScan(file, approvalsRow(`human:${ID}`, note))).length, 1, note.replace(ID, '<id>'));
  }
});

// ---- other rules

test('repository names and every other rule still fire on an allowed line', () => {
  const file = 'specs/011-x/approvals.md';
  const extra = ['secret', 'tooling', 'repo'].join('-');
  assert.equal(ownerFindings(repoScan(file, `human:${ID} moved ${OLD_REPO}`)).length, 1);
  assert.equal(ownerFindings(repoScan(file, `human:${ID} moved ${extra}`, { privateRepos: rules.privateRepoNames(extra) })).length, 1);
  const host = `human:${ID} see http://` + 'ci.' + 'corp/x';
  assert.ok(ruleIds(repoScan(file, host)).includes('private-host'));
  const key = `human:${ID} ` + '-----BEGIN ' + 'PRIVATE ' + 'KEY-----';
  assert.ok(ruleIds(repoScan(file, key)).includes('credential-shape'));
  const sandbox = `human:${ID} at ` + ['/', 'root', '/.', 'claude', '/projects/x/s.jsonl'].join('');
  assert.ok(ruleIds(repoScan(file, sandbox)).includes('sandbox-path'));
});

// ---- the npm scope

test('the scoped package form is no finding in a record or anywhere else', () => {
  for (const file of ['specs/011-x/plan.md', 'docs/x.md', 'packages/x/a.ts']) {
    for (const line of [`import '@${ID}/name';`, `'@${ID}/mission-ui'`]) {
      assert.deepEqual(ownerFindings(repoScan(file, line)), [], file);
      assert.deepEqual(ownerFindings(plainScan(file, line)), [], file);
    }
  }
});

// ---- committed links

test('a committed symbolic link at a record path is reported by the link rule', () => {
  const tracked = new Map([['docs/x.md', '100644']]);
  for (const [path, target] of [
    ['specs/011-x/spec.md', '../../docs/x.md'], ['triage/011-x.md', '../docs/x.md'], ['ops/002-y/approvals.md', '../../docs/x.md'],
  ]) {
    const found = rules.checkSymlinks([{ path, target, real: 'docs/x.md' }], tracked);
    assert.deepEqual(found.map((f) => [f.rule, f.file]), [['symlink', path]]);
  }
});

// ---- the listing

const FR002 = [
  String.raw`^triage\/[0-9]{3,}-[a-z0-9-]+\.md$`,
  String.raw`^(specs|ops)\/[0-9]{3,}-[a-z0-9-]+\/[^/]+\.md$`,
  String.raw`^(specs|ops)\/[0-9]{3,}-[a-z0-9-]+\/(reviews|checklists)\/(?:[^/]+\/)*[^/]+\.md$`,
  String.raw`^docs\/governance\/[a-z0-9][a-z0-9-]*-approvals\.md$`,
];

test('the rule exception is frozen, single, and holds exactly the four path patterns', () => {
  const list = rules.RULE_EXCEPTIONS;
  assert.ok(Array.isArray(list), 'RULE_EXCEPTIONS is exported');
  assert.equal(list.length, 1);
  assert.ok(Object.isFrozen(list));
  const [e] = list;
  assert.ok(Object.isFrozen(e));
  assert.ok(Object.isFrozen(e.filePatterns));
  assert.equal(e.rule, RULE);
  assert.equal(e.scope, 'bare organisation-name matches only; reference forms stay findings');
  assert.equal(typeof e.reason, 'string');
  assert.match(e.reason, /\bVII\b/);
  assert.match(e.reason, /\bVIII\b/);
  assert.match(e.reason, /sunset/i);
  assert.equal(e.filePatterns.length, 4);
  assert.deepEqual(e.filePatterns.map((re) => re.source), FR002);
  assert.deepEqual(e.filePatterns.map((re) => re.flags), ['', '', '', '']);
  // the original rules are untouched: the path allow-list still has its one entry
  assert.equal(rules.ALLOW_LIST.length, 1);
  const json = JSON.stringify(list, (k, v) => (v instanceof RegExp ? v.source : v));
  assert.ok(!ANY_ID.test(json), 'the exception never names the id');
});

test('the listing never prints the id', () => {
  const r = spawnSync('node', [SCRIPT, '--list-allowed'], { encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.ok(r.stdout.split('\n').some((l) => l.startsWith(`${RULE} `)), 'the rule exception is listed');
  assert.ok(!ANY_ID.test(r.stdout));
});

// ---- plant control: bound to the committed descriptor

const PLANT_A = `[${RULE}] plant-hygiene-operator-id.txt`;
const PLANT_B = `[${RULE}] ops/999-plant-hygiene/approvals.md`;
const PLANT_C = `[${RULE}] ops/999-plant-hygiene/contracts/x.md`;

function generate(plant) {
  const dir = mkdtempSync(join(tmpdir(), 'hyg-plant-'));
  try {
    const { target, generator } = plant.overlays[0];
    const r = spawnSync('sh', ['-c', generator], { cwd: dir, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return { target, text: readFileSync(join(dir, target), 'latin1') };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

test('the operator-id plants fail only through their path or their reference form', () => {
  const plants = JSON.parse(readFileSync(PLANTS, 'utf8'));
  const byPattern = (p) => plants.find((x) => x.expectFailPattern === p);
  for (const p of [PLANT_A, PLANT_B, PLANT_C]) assert.ok(byPattern(p), `plant ${p.replace(/^\[[^\]]+\] /, '')} exists`);
  const patterns = rules.RULE_EXCEPTIONS[0].filePatterns;
  const allowed = (path) => patterns.some((re) => re.test(path));

  const b = generate(byPattern(PLANT_B));
  assert.equal(b.target, 'ops/999-plant-hygiene/approvals.md');
  assert.ok(allowed(b.target), 'plant (b) sits at an allowed record path');
  assert.equal(ownerFindings(repoScan(b.target, b.text)).length, 1);
  const bareOnly = b.text.replace(new RegExp(`${PARTS.join('-')}/x`, 'gi'), 'x');
  assert.notEqual(bareOnly, b.text, 'plant (b) carries the reference form');
  assert.match(bareOnly, new RegExp(`human:${PARTS.join('-')}`, 'i'), 'the bare operator cell is kept');
  assert.deepEqual(ownerFindings(repoScan(b.target, bareOnly)), []);

  for (const p of [PLANT_A, PLANT_C]) {
    const g = generate(byPattern(p));
    assert.ok(!allowed(g.target), g.target);
    assert.equal(ownerFindings(repoScan(g.target, g.text)).length, 1, g.target);
  }
});
