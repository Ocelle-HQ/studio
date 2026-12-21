// The plant generator for security age exceptions (specs/003-security-age-exceptions, research R-06 § Plants,
// deviation Q8 in plan.md): the generated semver@7.8.5 entry passes the offline rule at any run time, so a plant
// reaches the path it proves, and `--advisory GHSA-bad` yields the hygiene plant's `advisory` defect. The run of
// check-hygiene.mjs on the generated file (it needs `yaml`) is in scripts/hygiene/security-age-exception.test.mjs.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { validateEntries } from './exceptions.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const GENERATOR = join(ROOT, 'scripts/supply-chain/plant-entry.mjs');
const EVIDENCE = join(ROOT, 'scripts/supply-chain/fixtures/semver-evidence.json');
const DAY = 24 * 60 * 60 * 1000;
const LOCKS = {
  pnpmLock: readFileSync(join(ROOT, 'pnpm-lock.yaml'), 'utf8'),
  cargoLock: existsSync(join(ROOT, 'Cargo.lock')) ? readFileSync(join(ROOT, 'Cargo.lock'), 'utf8') : null,
};
const INVALID_ENTRY_PATTERN = '[security-age-exception] .github/security-age-exceptions.json: npm:semver@7.8.5: advisory';

/** Run the generator with `args` in a scratch directory; returns its exit status and the file it wrote (or null). */
function generate(args, { out = true } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'plant-entry-'));
  const target = join(dir, '.github', 'security-age-exceptions.json');
  try {
    mkdirSync(dirname(target), { recursive: true });
    const argv = out ? [...args, '--out', target] : args;
    const r = spawnSync(process.execPath, [GENERATOR, ...argv], { cwd: dir, encoding: 'utf8' });
    return { status: r.status, text: existsSync(target) ? readFileSync(target, 'utf8') : null };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function generateAt(nowMs, ...args) {
  const r = generate(['--now', new Date(nowMs).toISOString(), ...args]);
  assert.equal(r.status, 0, `the generator exited ${r.status}`);
  assert.notEqual(r.text, null, 'the generator wrote no file');
  return r.text;
}

for (const [label, offset] of [['at the real date', 0], ['15 days ahead', 15 * DAY], ['400 days ahead', 400 * DAY]]) {
  test(`the generated semver@7.8.5 entry passes validateEntries ${label}`, () => {
    const now = Date.now() + offset;
    const text = generateAt(now);
    const file = JSON.parse(text);
    assert.equal(file.version, 1);
    assert.equal(file.entries.length, 1);
    const [entry] = file.entries;
    assert.equal(`${entry.ecosystem}:${entry.package}@${entry.version}`, 'npm:semver@7.8.5');
    assert.equal(entry.kind, 'advisory');
    assert.equal(entry.advisory, 'GHSA-c2qf-rxjj-qqgw');
    assert.deepEqual(entry.fixes, { introduced: '7.0.0', fixed: '7.5.2' });
    // run-time timestamps: published one day before the clock, expires 14 days later, added on the clock's date
    assert.equal(Date.parse(entry.published), Math.floor(now / 1000) * 1000 - DAY);
    assert.equal(Date.parse(entry.expires), Date.parse(entry.published) + 14 * DAY);
    assert.equal(entry.added, new Date(now).toISOString().slice(0, 10));
    // the committed evidence fragment, verbatim
    assert.deepEqual(entry.evidence, JSON.parse(readFileSync(EVIDENCE, 'utf8')));
    const r = validateEntries(text, LOCKS, now);
    assert.deepEqual(r.findings, []);
    assert.equal(r.valid.length, 1);
  });
}

test('the evidence fixture is the recorded OSV evidence of GHSA-c2qf-rxjj-qqgw for npm semver', () => {
  assert.ok(existsSync(EVIDENCE), 'the evidence fixture is missing');
  const ev = JSON.parse(readFileSync(EVIDENCE, 'utf8'));
  assert.deepEqual(Object.keys(ev).sort(), ['affected', 'aliases', 'modified', 'osv_id', 'withdrawn']);
  assert.equal(ev.osv_id, 'GHSA-c2qf-rxjj-qqgw');
  assert.deepEqual(ev.aliases, ['CVE-2022-25883']);
  assert.equal(ev.withdrawn, null);
  assert.ok(ev.affected.length > 0);
  for (const b of ev.affected) assert.deepEqual(b.package, { ecosystem: 'npm', name: 'semver' });
  assert.ok(ev.affected.some((b) => b.ranges.some((r) => JSON.stringify(r.events) === JSON.stringify([{ introduced: '7.0.0' }, { fixed: '7.5.2' }]))));
});

for (const [label, offset] of [['at the real date', 0], ['15 days ahead', 15 * DAY], ['400 days ahead', 400 * DAY]]) {
  test(`--advisory GHSA-bad yields an advisory finding and no expired one ${label}`, () => {
    const now = Date.now() + offset;
    const r = validateEntries(generateAt(now, '--advisory', 'GHSA-bad'), LOCKS, now);
    const codes = r.findings.map((f) => f.code);
    assert.ok(codes.includes('advisory'), codes.join(', '));
    assert.ok(!codes.includes('expired'), codes.join(', '));
    assert.ok(!codes.includes('unused entry'), codes.join(', '));
    assert.ok(r.findings.some((f) => f.message.startsWith('npm:semver@7.8.5: advisory:')), codes.join(', '));
    assert.deepEqual(r.valid, []);
  });
}

test('without --out the generator writes .github/security-age-exceptions.json under the working directory', () => {
  const dir = mkdtempSync(join(tmpdir(), 'plant-entry-cwd-'));
  try {
    mkdirSync(join(dir, '.github'));
    const r = spawnSync(process.execPath, [GENERATOR], { cwd: dir, encoding: 'utf8' });
    assert.equal(r.status, 0, `the generator exited ${r.status}`);
    const file = JSON.parse(readFileSync(join(dir, '.github/security-age-exceptions.json'), 'utf8'));
    assert.equal(file.entries[0].version, '7.8.5');
    // the real clock: valid now
    assert.deepEqual(validateEntries(JSON.stringify(file), LOCKS, Date.now()).findings, []);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('an unknown argument or a bad --now is refused with exit 2 and writes nothing', () => {
  for (const args of [['--bogus'], ['--now', 'yesterday'], ['--advisory']]) {
    const r = generate(args);
    assert.equal(r.status, 2, args.join(' '));
    assert.equal(r.text, null, args.join(' '));
  }
});

test('the hygiene invalid-entry plant runs this generator with --advisory GHSA-bad on the exceptions file', () => {
  const plants = JSON.parse(readFileSync(join(ROOT, 'gates/plants/hygiene/plant.json'), 'utf8'));
  const plant = plants.find((p) => p.expectFailPattern === INVALID_ENTRY_PATTERN);
  assert.ok(plant, 'no hygiene plant with the invalid-entry pattern');
  assert.deepEqual(plant.overlays.map((o) => [o.target, o.generator]), [
    ['.github/security-age-exceptions.json', 'node scripts/supply-chain/plant-entry.mjs --advisory GHSA-bad'],
  ]);
});
