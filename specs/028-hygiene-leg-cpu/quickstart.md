# Quickstart: proving mission 028

Run from the repository root after `pnpm install` (frozen lockfile). Evidence goes to
`specs/028-hygiene-leg-cpu/evidence/` (data-model); redact before committing
(`tooling/speckit/bin/redact-sandbox-paths.sh --in-place <file>`).

## Phase 1 (#179)

1. Unit and fixture equivalence (every change): `node --test scripts/hygiene` → all pass, including
   `line-guards`, `equivalence` and `equivalence-fixtures`.
2. Full equivalence against the baseline (phase head):
   `node scripts/hygiene/equivalence.mjs compare --baseline <baseline sha> --evidence specs/028-hygiene-leg-cpu/evidence/equivalence.json`
   → exit 0, `differences: 0`, every plant listed.
3. Control: `node scripts/hygiene/equivalence.mjs compare --baseline <baseline sha> --control private-host` → exit 1,
   naming the first differing tree and mode.
4. CPU (SC-001): 7 alternating runs each of the baseline scanner (extracted as in the contract) and the new one,
   `node scripts/check-hygiene.mjs`, user+sys; median reduction ≥ 40 %.
5. Gate unchanged: `pnpm hygiene && pnpm test:scripts && pnpm test:terminology`; `node scripts/gate-proof.mjs coverage`;
   `node scripts/gate-proof.mjs leg --gate hygiene --jobs 4` → clean run exits 0, every plant refused.
6. Diff review: `git diff <baseline>..HEAD -- scripts/check-hygiene.mjs gates/ .github/ package.json pnpm-lock.yaml`
   shows no change outside plan D2/D3 (none to `listFiles`, `git()`, `walkDir`, `readText`, `parseArgs`, `print`).

## Phase 2 (#180)

1. Before (phase 1 head): per-file wall times alone, `test:scripts` 5 runs, leg 3 runs →
   `evidence/phase-2-before.json`; `node scripts/test-inventory.mjs record --out specs/028-hygiene-leg-cpu/evidence/test-inventory-phase-1.txt`.
2. Operator sets SC-002 (gate).
3. After (phase 2 head): `node scripts/test-inventory.mjs compare --expected specs/028-hygiene-leg-cpu/evidence/test-inventory-phase-1.txt`
   → exit 0; control with one test deleted in a temporary copy → exit 1.
4. Per-file times again, slowest ≤ SC-002; `test:scripts` and leg medians within 105 % of the phase 1 head (SC-007),
   alternating heads on one machine.
5. `node tooling/speckit/bin/sync-check.mjs` in sync; `node scripts/gate-proof.mjs coverage`; the pooled leg passes;
   `plant-hygiene-node-test` still applies and is refused.

## Mission (CI)

Two runs of `Gate: proof (hygiene)` at the final head (triggered and relayed by the orchestrator) → `evidence/leg.json`
`ci[]`; SC-003 judged there.
