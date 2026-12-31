// Per-plant measurement for the hygiene proof leg: apply each plant, run the ciCommand's && stages one by one
// (timing each, stopping at the first failure), record whether expectFailPattern is in that stage's output, restore.
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
const root = process.argv[2];
const { loadPlants, applyPlant, restorePlant } = await import(join(root, 'scripts/gate-proof/lib.mjs'));
const env = { ...process.env, pnpm_config_verify_deps_before_run: 'false' };
function runStages(cmd, pattern) {
  const out = [];
  for (const s of cmd.split(' && ')) {
    const t0 = Date.now();
    const r = spawnSync('/bin/sh', ['-c', s], { cwd: root, env, encoding: 'utf8', maxBuffer: 1 << 28 });
    const o = (r.stdout ?? '') + (r.stderr ?? '');
    out.push({ stage: s.split(' ').slice(0, 3).join(' '), ms: Date.now() - t0, status: r.status, hit: pattern ? o.includes(pattern) : null });
    if (r.status !== 0) break;
  }
  return out;
}
const plants = loadPlants(root, 'hygiene');
console.log(JSON.stringify({ clean: runStages(plants[0].ciCommand, null) }));
if (process.argv[3] === 'clean') process.exit(0);
for (const [i, p] of plants.entries()) {
  const created = []; let written = [];
  try {
    written = await applyPlant(root, join(root, 'gates/plants'), p, created);
    console.log(JSON.stringify({ i, pattern: p.expectFailPattern, prepare: !!p.prepare, stages: runStages(p.ciCommand, p.expectFailPattern) }));
  } finally { restorePlant(root, written, created); }
}
