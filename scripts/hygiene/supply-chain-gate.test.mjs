// The supply-chain gate's place in CI (specs/003-security-age-exceptions, FR-009, FR-010, FR-014, contracts/cli.md §
// ci.yml, research R-05, R-06, deviation Q8 in plan.md): the job, its proof-leg matrix entry, `all.needs`, the proof
// record schema enum and the plants. Read as text (built-ins only), so the test runs where `yaml` is not installed;
// the YAML-parsed structure is also checked by checkGateStructure in the hygiene scan.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CI = readFileSync(join(ROOT, '.github/workflows/ci.yml'), 'utf8');
const COMMAND = 'node scripts/supply-chain/check.mjs --online';
const PLANT_DIR = join(ROOT, 'gates/plants/supply-chain');

/** The text block of job `id`: its `  id:` line up to the next two-space-indented key. */
function job(id) {
  const lines = CI.split('\n');
  const start = lines.indexOf(`  ${id}:`);
  if (start < 0) return null;
  let end = start + 1;
  while (end < lines.length && !/^ {2}\S/.test(lines[end]) && !/^\S/.test(lines[end])) end += 1;
  return lines.slice(start, end).filter((l) => !/^\s*#/.test(l)).join('\n');
}

test('ci.yml has the job supply-chain, "Gate: supply-chain", timeout 3 min, read-only, no install, the gate step, on every run', () => {
  const j = job('supply-chain');
  assert.ok(j, 'no job supply-chain in ci.yml');
  assert.match(j, /^ {4}name: (["'])Gate: supply-chain\1$/m);
  assert.match(j, /^ {4}timeout-minutes: 3$/m);
  assert.match(j, /^ {4}permissions:\n {6}contents: read$/m);
  assert.match(j, /uses: actions\/checkout@[0-9a-f]{40} # v\S+\n {8}with:\n {10}persist-credentials: false$/m);
  assert.match(j, /^ {6}- uses: \.\/\.github\/actions\/node$/m);
  // Node only: no pnpm, no locked fetch, no install
  assert.doesNotMatch(j, /pnpm:|fetch:|install:/);
  assert.match(j, new RegExp(`^ {6}- name: supply-chain\\n {8}id: gate\\n {8}run: ${COMMAND.replace(/[.]/g, '\\.')}$`, 'm'));
  assert.doesNotMatch(j, /^ {6}if:|continue-on-error/m);
  // every pull request and push to main, never path-filtered (SPEC-1-02 -> A)
  const on = CI.slice(CI.indexOf('\non:'), CI.indexOf('\npermissions:'));
  assert.ok(on.includes('pull_request:') && on.includes('push:'), on);
  assert.doesNotMatch(on, /paths/);
});

test('the proof-leg matrix lists supply-chain with timeout 8 and no pnpm, fetch or install', () => {
  const leg = job('proof-leg');
  assert.ok(leg, 'no proof-leg job');
  const gates = /^ {8}gate: \[([^\]]*)\]$/m.exec(leg);
  assert.ok(gates, 'no matrix gate list');
  assert.ok(gates[1].split(',').map((s) => s.trim()).includes('supply-chain'), gates[1]);
  assert.match(leg, /^ {10}- gate: supply-chain\n {12}timeout: 8\n {12}pnpm: 'false'\n {12}fetch: ''\n {12}install: 'false'$/m);
});

test('all.needs holds supply-chain', () => {
  const all = job('all');
  const needs = /^ {4}needs: \[([^\]]*)\]$/m.exec(all ?? '');
  assert.ok(needs, 'no all.needs list');
  assert.ok(needs[1].split(',').map((s) => s.trim()).includes('supply-chain'), needs[1]);
});

test('the proof record schema lists supply-chain in its gate enum', () => {
  const schema = JSON.parse(readFileSync(join(ROOT, 'kitty-specs/storybook-scaffold-01M3SYDA/contracts/gate-proof-record.schema.json'), 'utf8'));
  const gate = schema.properties.gates.items.properties.gate;
  assert.ok(gate.enum.includes('supply-chain'), gate.enum.join(', '));
});

test('gates/plants/supply-chain holds only plant.json (deviation Q8)', () => {
  assert.ok(existsSync(PLANT_DIR), 'no gates/plants/supply-chain');
  assert.deepEqual(readdirSync(PLANT_DIR), ['plant.json']);
});

test('the supply-chain plants: fix available and publish time mismatch (generated entry), not in index (Cargo.lock)', () => {
  assert.ok(existsSync(join(PLANT_DIR, 'plant.json')), 'no gates/plants/supply-chain/plant.json');
  const plants = JSON.parse(readFileSync(join(PLANT_DIR, 'plant.json'), 'utf8'));
  assert.equal(plants.length, 3);
  for (const p of plants) {
    assert.equal(p.gate, 'supply-chain');
    assert.equal(p.ciCommand, COMMAND);
    assert.equal(p.command, undefined, 'a plant runs the gate ciCommand, never its own command');
  }
  const byPattern = Object.fromEntries(plants.map((p) => [p.expectFailPattern, p]));
  assert.deepEqual(Object.keys(byPattern).sort(), [
    'cargo:serde@999.0.0: not in index',
    'npm:semver@7.8.5: fix available',
    'npm:semver@7.8.5: publish time mismatch',
  ]);
  for (const pattern of ['npm:semver@7.8.5: fix available', 'npm:semver@7.8.5: publish time mismatch']) {
    assert.deepEqual(byPattern[pattern].overlays.map((o) => [o.target, o.generator]), [
      ['.github/security-age-exceptions.json', 'node scripts/supply-chain/plant-entry.mjs'],
    ]);
  }
  const serde = /^name = "serde"\nversion = "([^"]+)"\n/m.exec(readFileSync(join(ROOT, 'Cargo.lock'), 'utf8'));
  assert.ok(serde, 'serde is not in Cargo.lock');
  const cargo = byPattern['cargo:serde@999.0.0: not in index'];
  assert.deepEqual(cargo.overlays.map((o) => o.target), ['Cargo.lock']);
  assert.deepEqual(cargo.overlays[0].edits, [{ find: `name = "serde"\nversion = "${serde[1]}"\n`, replace: 'name = "serde"\nversion = "999.0.0"\n' }]);
});
