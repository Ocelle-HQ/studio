# Phase 1 review round 5: fixes

Tested candidate: `fcce7bc09d8b38b85caa45ea840d13e3f8bcf7d9`. No red commit: the finding is lint only.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| OP-01 | fixed | skipped: no behaviour change (lint) | `tooling/speckit/test/phase-paths.test.mjs:267`: `let config = null;` becomes `let config;`. The `try` assigns the parsed JSON and the `catch` still assigns `null`, so every path assigns `config` before the `assert.deepEqual` reads it; the test asserts the same value as before |

Checks on the candidate:
- `node --test tooling/speckit/test/phase-paths.test.mjs`: 20/20.
- `npm run test:scripts`: 921/921, 0 skipped.
- `npm run hygiene`: 0 findings.
- `npx eslint .`: the phase 1 site is clean; the one remaining error is phase 5's `tooling/speckit/test/verdict.test.mjs:72` (phase 5 round 4 OP-01), fixed in that phase's own fix run.

The known red/green check gaps are covered by approvals rows `tdd-gap-phase-1`, `tdd-gap-phases-2-8` and
`tdd-gap-merge-artifact-landing`.
