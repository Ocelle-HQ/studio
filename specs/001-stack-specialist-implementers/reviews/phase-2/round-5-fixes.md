# Phase 2 review round 5: fixes

Phase 2 has no `route.json` because it predates routing records. The router, run without `--record`, prints
`implementer-ivan`; no record was created.

Tested candidate: `ef9886f0f60a6e466c96eecdb7b7cecd9efa297f`. No red commit this round: R5-02 is a docs change and
R5-03 is a lint change with no behaviour change, so no test can fail first.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R5-01 | disputed: environmental gaps accepted by the operator (tdd-gap-phases-2-8, tdd-gap-merge-artifact-landing); no code change | none | `reviews/phase-2/tdd-check.json` |
| R5-02 | fixed | skipped: docs only | `docs/development-workflow.md` § Routing record: HEAD decides, the record is committed whenever HEAD does not hold it (also after a refused commit), nothing is committed only when HEAD already holds it, and the script never exits 0 unless HEAD holds the record, as in `contracts/route-cli.md` § `route.sh` |
| R5-03 | fixed | skipped: no behaviour change (lint) | `tooling/speckit/bin/route-implementer.mjs` (`let real;` in the feature directory check and in `confineRecord`), `tooling/speckit/test/studio-story-workflow.test.mjs` (`let reg;`). `phase-paths.test.mjs:267` (phase 1) and `verdict.test.mjs:72` (phase 5) are left to their phases |
| R5-04 | deferred: note, optional | none | none |
| R5-05 | deferred: note, optional | none | none |
| R5-06 | deferred: note, not new code in this phase | none | none |

## Checks

Checks on the candidate:
- `npx eslint .` (with `main`'s `@eslint/js` 10.0.1 from merge `b73181f`): only the two out-of-phase sites,
  `phase-paths.test.mjs:267` and `verdict.test.mjs:72`.
- `npm run test:scripts`: 921/921 pass, 0 skipped.
- `npm run hygiene`: copies in sync, 0 findings.
