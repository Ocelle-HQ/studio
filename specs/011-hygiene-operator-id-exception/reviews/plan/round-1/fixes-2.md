# Squad round 1: fixes 2

"The id" is the string `PRIVATE_OWNER` in `scripts/hygiene/rules.mjs` matches; it is not spelled out here.

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-CI-PERF-1-001 | decided: (b) | plan.md D4 "Plants and harness": `applyPlant`'s push order into `created` carries no meaning; `restorePlant` sorts a copy of the whole `created` list by path depth descending (most `/`-separated segments first) and tries each directory in that order, once empty, so a child always goes before its parent. plan.md D3 T-RESTORE-DIRS: states that `created` is `[ops/999-p, ops/999-p/contracts]` after apply, so the test pins the depth sort rather than the push order. research.md R4 and data-model.md § Plant-created directories (both rows) say the same. The spec (FR-009) is unchanged: it states the outcome, not the order. |
