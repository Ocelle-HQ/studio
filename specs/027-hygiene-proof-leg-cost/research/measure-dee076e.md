# Per-plant measurement of the hygiene proof leg at dee076e

**Who**: the orchestrator of the run, before specify (mission 027, #164).
**Commit**: `dee076ebc70fc58758e04bae2bca58fc27d94b2b` (main after #162).
**Setup**: the setup the CI leg uses: `node .github/scripts/locked-fetch.mjs yaml ajv`, no workspace install,
`pnpm_config_verify_deps_before_run=false`. The container has 4 vCPUs (Xeon 2.1 GHz) and Node v22.24.0. CI pins
v22.22.2.
**Method**: `measure-stages.mjs` (this directory) loads `gates/plants/hygiene/plant.json` with the harness's own
`loadPlants`. It runs the clean `ciCommand`, then applies each plant with the harness's `applyPlant`. For each plant
it runs the `&&` stages of `ciCommand` one at a time, timing each one, and stops at the first failing stage. It
records whether `expectFailPattern` is in that stage's output, then restores the plant with `restorePlant`. Running a
chain's stages one by one gives the same result as running the chain, because `&&` stops at the first non-zero exit.
Raw data: `measure-dee076e.jsonl`.

This is a local measurement. The harness logs only the leg's total (`gate-proof: hygiene proven (... N ms)`), so CI
has no per-plant breakdown today (FR-001 adds one).

## Clean run

| Stage | ms |
|---|---:|
| `node tooling/speckit/bin/sync-check.mjs` | 49 |
| `node scripts/check-hygiene.mjs` | 10 536 |
| `pnpm test:scripts` | 46 271 |
| `pnpm test:terminology` | 752 |
| **Total** (first run, cold) | **57 608** |

A second clean run inside the full measurement took 52 335 ms.

## Planted runs

| Refused by | Plants | ms each | ms together |
|---|---:|---:|---:|
| `node scripts/check-hygiene.mjs` | 25 | 6 282-7 769 | 177 230 |
| `pnpm test:scripts` (`plant-hygiene-node-test`) | 1 | 51 939 | 51 939 |
| `node tooling/speckit/bin/sync-check.mjs` (story `scripts/verdict.sh` differs) | 1 | 41 | 41 |

All 27 plants exited non-zero, and each one's `expectFailPattern` appeared in the output of the refusing stage.
Leg total in this measurement: 281 831 ms. CI on main after #162 took about 336 s.

## Reading

- The issue's diagnosis, "each planted run repeats test:scripts", holds for 1 plant of 27. The other 26 stop before
  `test:scripts` at the `&&` chain.
- The dominant cost is the full `check-hygiene.mjs` scan, repeated in 25 planted runs plus the clean run: about 63%
  of the leg.
- `test:scripts` runs twice: once in the clean run and once for `plant-hygiene-node-test`. It is about 35% of the leg
  today, and it is the part that grows with PR #150 (mission 014, 1381 tests). On #150, CI measured 365 002 ms (job
  161746573234, 1e62c37), about 9.5 min (job 161727040198, a1dd3c7) and 589 387 ms (job 161806339634, 4c6e631, timed
  out with setup).
- Each plant #162 added costs one check-hygiene scan, about 7 s locally. Across #162, CI's leg grew by about 131 s,
  more than 4 scans would explain. That growth also includes #162's new tests, which run twice in `test:scripts`,
  and any change in check-hygiene's own cost. Without a per-plant breakdown in CI (FR-001), the split is unknown.
