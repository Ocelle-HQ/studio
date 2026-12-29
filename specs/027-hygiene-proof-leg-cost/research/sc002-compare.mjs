// SC-002 check for the hygiene proof leg's CI logs (landing task L2). No arguments: every input is a fixed file next
// to this script or in the repository's plant set. Usage: node specs/027-hygiene-proof-leg-cost/research/sc002-compare.mjs
// It compares each ci-<sha>-job-<id>.log here with plant.json at that log's commit (main can add plants after a run)
// and with measure-dee076e.jsonl, matching runs to plants by plant id
// and exact expectFailPattern (ARCH-008): the clean run exits 0, every plant is refused with its own pattern, and the
// plants of the dee076e measurement are refused at the stage recorded there.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = new URL('./', import.meta.url);
const read = (rel, base = here) => readFileSync(fileURLToPath(new URL(rel, base)), 'utf8');
const logs = readdirSync(fileURLToPath(here)).filter((f) => /^ci-[0-9a-f]+-job-\d+\.log$/.test(f)).sort();
const base = read('measure-dee076e.jsonl').trim().split('\n').map((l) => JSON.parse(l)).filter((r) => 'i' in r);
const root = fileURLToPath(new URL('../../../', here));
const plantsAt = (sha) => {
  const plants = JSON.parse(execFileSync('/usr/bin/git', ['show', `${sha}:gates/plants/hygiene/plant.json`], { cwd: root, encoding: 'utf8' }));
  return plants.plants || plants;
};
const baseStage = new Map(base.map((r) => [r.i, { pattern: r.pattern, stage: r.stages.findIndex((s) => s.hit) }]));
let bad = 0;
if (logs.length === 0) { bad++; console.log('no ci-*.log files found'); }
for (const log of logs) {
  const list = plantsAt(/^ci-([0-9a-f]+)-job-/.exec(log)[1]);
  const runs = new Map();
  let clean = null;
  for (const l of read(log).split('\n')) {
    let m = /^gate-proof: hygiene run plant (\d+) '(.*)' worker (\d+) start \d+ ms exit (\d+) \d+ ms stage (\d+) /.exec(l);
    if (m) { runs.set(Number(m[1]), { pattern: m[2], exit: Number(m[4]), stage: Number(m[5]) }); continue; }
    m = /^gate-proof: hygiene run clean worker \d+ start \d+ ms exit (\d+) /.exec(l);
    if (m) clean = Number(m[1]);
  }
  const out = [];
  if (clean !== 0) { bad++; out.push('clean not exit 0'); }
  if (runs.size !== list.length) { bad++; out.push(`runs ${runs.size} != plants ${list.length}`); }
  list.forEach((p, id) => {
    const r = runs.get(id);
    if (!r) { bad++; out.push(`plant ${id} missing`); return; }
    if (r.pattern !== p.expectFailPattern) { bad++; out.push(`plant ${id} pattern differs`); }
    if (r.exit === 0) { bad++; out.push(`plant ${id} not refused`); }
    const b = baseStage.get(id);
    if (b) {
      if (b.pattern !== p.expectFailPattern) { bad++; out.push(`plant ${id} base pattern differs`); }
      if (b.stage !== r.stage) { bad++; out.push(`plant ${id} stage ${r.stage} != base ${b.stage}`); }
    } else out.push(`new plant ${id} '${r.pattern}' refused at stage ${r.stage}`);
  });
  console.log(log, `clean ${clean}, ${runs.size} plant runs of ${list.length} plants, base plants compared ${baseStage.size}`);
  out.forEach((o) => console.log('  ' + o));
}
console.log(bad ? `SC-002 FAIL (${bad})` : 'SC-002 ok');
process.exit(bad ? 1 : 0);
