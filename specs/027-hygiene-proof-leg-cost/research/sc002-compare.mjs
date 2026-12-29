import { readFileSync } from 'node:fs';
const [, , jsonl, plantJson, ...logs] = process.argv;
const base = readFileSync(jsonl, 'utf8').trim().split('\n').map(JSON.parse).filter((r) => 'i' in r);
const plants = JSON.parse(readFileSync(plantJson, 'utf8'));
const list = plants.plants || plants;
const baseStage = new Map(base.map((r) => [r.i, { pattern: r.pattern, stage: r.stages.findIndex((s) => s.hit) }]));
let bad = 0;
for (const log of logs) {
  const lines = readFileSync(log, 'utf8').split('\n');
  const runs = new Map();
  let clean = null;
  for (const l of lines) {
    let m = l.match(/^gate-proof: hygiene run plant (\d+) '(.*)' worker (\d+) start \d+ ms exit (\d+) \d+ ms stage (\d+) /);
    if (m) { runs.set(+m[1], { pattern: m[2], exit: +m[4], stage: +m[5] }); continue; }
    m = l.match(/^gate-proof: hygiene run clean worker \d+ start \d+ ms exit (\d+) /);
    if (m) clean = +m[1];
  }
  const out = [];
  if (clean !== 0) { bad++; out.push('clean not exit 0'); }
  if (runs.size !== list.length) { bad++; out.push(`runs ${runs.size} != plants ${list.length}`); }
  list.forEach((p, id) => {
    const r = runs.get(id);
    if (!r) { bad++; return out.push(`plant ${id} missing`); }
    if (r.pattern !== p.expectFailPattern) { bad++; out.push(`plant ${id} pattern differs`); }
    if (r.exit === 0) { bad++; out.push(`plant ${id} not refused`); }
    const b = baseStage.get(id);
    if (b) {
      if (b.pattern !== p.expectFailPattern) { bad++; out.push(`plant ${id} base pattern differs`); }
      if (b.stage !== r.stage) { bad++; out.push(`plant ${id} stage ${r.stage} != base ${b.stage}`); }
    } else out.push(`new plant ${id} '${r.pattern}' refused at stage ${r.stage}`);
  });
  console.log(log.split('/').pop(), `clean ${clean}, ${runs.size} plant runs, base plants compared ${[...baseStage.keys()].length}`);
  out.forEach((o) => console.log('  ' + o));
}
console.log(bad ? `SC-002 FAIL (${bad})` : 'SC-002 ok');
process.exit(bad ? 1 : 0);
