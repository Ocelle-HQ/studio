# Quickstart: proving mission 028

Run from the repository root after `pnpm install` (frozen lockfile). Evidence goes to
`specs/028-hygiene-leg-cpu/evidence/` (data-model); redact before committing
(`tooling/speckit/bin/redact-sandbox-paths.sh --in-place <file>`).

## Phase 1 (#179, plus the inventory tool)

1. Unit and fixture equivalence (every change): `node --test scripts/hygiene` → all pass, including
   `line-guards`, `equivalence` and `equivalence-fixtures`; `node --test scripts/test-inventory.test.mjs
   tooling/speckit/test/story-test-lists.test.mjs` → pass.
2. Expected file (once, green step 2):
   `node scripts/hygiene/equivalence.mjs record --baseline <baseline sha>` → writes
   `scripts/hygiene/fixtures/equivalence-expected.json` from the baseline scanner; a second run without `--force`
   refuses. Later: `git log --oneline <baseline sha>..HEAD -- scripts/hygiene/fixtures/equivalence-expected.json`
   lists exactly one commit.
3. Full equivalence against the baseline (phase head, clean working tree):
   `node scripts/hygiene/equivalence.mjs compare --baseline <baseline sha> --evidence specs/028-hygiene-leg-cpu/evidence/equivalence.json`
   → exit 0, `differences: 0`, every plant listed as `plant:<index>:<expectFailPattern>`, no tree case exiting 2,
   scanner blob ids matching `baseline.json` and HEAD. The phase review re-runs this command independently.
4. Control: `node scripts/hygiene/equivalence.mjs compare --baseline <baseline sha> --control private-host` → exit 1,
   naming the first differing tree and mode.
5. CPU (SC-001): 7 alternating runs each of `node <baseline scanner dir>/check-hygiene.mjs --root <repository root>`
   (extracted as in the contract) and `node scripts/check-hygiene.mjs --root <repository root>`, user+sys, exit
   status and count line per run; median reduction ≥ 40 %.
6. New tests' cost (D6): `node --test scripts/hygiene/line-guards.test.mjs scripts/hygiene/equivalence.test.mjs
   scripts/hygiene/equivalence-fixtures.test.mjs scripts/test-inventory.test.mjs`, at least 5 runs, median
   user+sys ≤ 5 s.
7. Gates unchanged: `pnpm hygiene && pnpm test:scripts && pnpm test:terminology`; `pnpm test:contract`;
   `node scripts/gate-proof.mjs coverage`; `node scripts/gate-proof.mjs leg --gate hygiene --jobs 4` → clean run exits
   0, every plant refused; `node scripts/gate-proof.mjs leg --gate contract` (default `--jobs 1`, as CI runs it) → passes (the contract gate
   calls `scanText`).
8. Diff review: `git diff <baseline>..HEAD -- scripts/check-hygiene.mjs scripts/contract/ gates/ .github/ package.json pnpm-lock.yaml`
   shows no change outside plan D2/D3 and the `test:scripts` entry for `scripts/test-inventory.test.mjs` (none to
   `listFiles`, `git()`, `walkDir`, `readText`, `parseArgs`, `print`).

## Phase 2 (#180)

1. Before (phase 1 head, which holds the inventory tool): per-file wall times alone, `test:scripts` 5 runs, leg at
   least 7 runs → `evidence/phase-2-before.json`;
   `node scripts/test-inventory.mjs record --out specs/028-hygiene-leg-cpu/evidence/test-inventory-phase-1.txt`.
2. Operator sets SC-002 (gate).
3. After (phase 2 head): `node scripts/test-inventory.mjs compare --expected specs/028-hygiene-leg-cpu/evidence/test-inventory-phase-1.txt`
   → exit 0; control with one test deleted in a temporary copy → exit 1.
4. Per-file times again, slowest ≤ SC-002; `test:scripts` (5 runs) and leg (at least 7 runs) medians within 105 % of
   the phase 1 head (SC-007), alternating heads on one machine; a ratio above 1.05 with overlapping run ranges is
   recorded as inconclusive for the operator.
5. `node tooling/speckit/bin/sync-check.mjs` in sync; `node scripts/gate-proof.mjs coverage`; the pooled leg passes;
   `plant-hygiene-node-test` still applies and is refused.

## Mission (CI)

Two runs of `Gate: proof (hygiene)` at the final head with no new commit: the run the final push triggers, then a
re-run of that job in the same workflow run (relayed by the orchestrator with run id, run attempt, job id and sha;
both completed) → `evidence/leg.json` `ci[]`. Local leg CPU at the final head (`--jobs 4`) for the floor; SC-003
judged there.
