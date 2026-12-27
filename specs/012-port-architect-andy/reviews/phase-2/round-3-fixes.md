# Phase 2, review round 3: fixes

Tested candidate: `ac92f521a637f78c651cf590b9dd9e156e8aca54`. Red commit `16a6342ce809032be2a20be858cc2b7ba15afa84`
(label `fix-3` in `red-commits`, log `red-fix-3.log`): `red.sh 2 fix-3` reported tests only, exit 1, recorded. The
new test fails there because `architecture_legacy` has 13 entries without 021 and the comment states 13. The log also
has the three hygiene failures (`cargo-pins` #9, `operator-id` #6, `rust-toolchain` #5) that come from the temp tree.
They appear in every earlier red and check log of this feature (see round 1 R1-01) and are not caused by this change.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| OP-01 | fixed | `tooling/speckit/test/review-plan.test.mjs` "architecture_legacy pins the landing re-probe result, 021 included, and the comment counts it" (pins the exact 14-entry list in directory order and requires `Result: 14 directories` in the comment) | `tooling/speckit/governance/classes.json`: `specs/021-constitution-ii-spec-kit-reader` appended to `architecture_legacy` (sorted order kept); `architecture_legacy_comment` records the phase 2 seed (13), the landing re-probe (round 3, OP-01) and the new count (14). Nothing installs `classes.json`, so `install.sh` had nothing to re-render, and sync-check passes. |

## Checks run at the candidate

| Command | Result |
|---|---|
| `npm run test:scripts` | pass, 701/701 |
| `node tooling/speckit/bin/sync-check.mjs` | pass, exit 0 |
| `npm run hygiene` | sync-check passes; 0 findings |
| `npx eslint --max-warnings 0 tooling/speckit/test/review-plan.test.mjs` | pass |
| `tdd-check.sh 2` | not run by the implementer; the orchestrator runs it |
