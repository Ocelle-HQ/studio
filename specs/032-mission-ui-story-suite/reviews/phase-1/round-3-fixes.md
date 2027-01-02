# Phase 1, round 3 fixes (operator round at landing)

Red commit: 3106ea1a (red.sh 1 fix-3: recorded, exit 1; log red-fix-3.log). It re-lands the red test of 84c553c8,
which could not be recorded on the merged tree and was undone by e160d33c.
Tested candidate: 97916eda. Checks: node --test story-bound, story-test-exit, story-browser, story-suites,
story-test-lists (463/463) and story-test-fixtures (66/66); ESLint on story-bound.mjs, stubs.mjs and
story-bound.test.mjs reports no problems. ESLint on tooling/speckit still reports story-test-exit.test.mjs:2486
no-unused-vars, which is phase 2 round 3 OP-01 and is not in this phase's scope.

| ID | Resolution | Red test | Where |
|---|---|---|---|
| OP-01 | fixed: the signal handlers and the timer call `finish(...).catch(fail)`; a rejection writes a message and exits 2. No red: a rejection of endTree is not reachable from the helper's interface (it catches its own kill errors, and ps failures give an empty table). | none (not observable) | tooling/speckit/bin/story-bound.mjs main() |
| OP-02 | fixed: ps is resolved from exported `PS_LOCATIONS` (absolute paths), never PATH; no ps found gives an empty table, as a failing ps did before. | story-bound OP-02 test in tooling/speckit/test/story-bound.test.mjs (3106ea1a) | tooling/speckit/bin/story-bound.mjs PS_LOCATIONS, processTable() |
| OP-03 | fixed: `missing` defaults to `''` so it compares string to string; `unhandled` is written when `Array.isArray(unhandled)` (callers pass an array or null, so behaviour is unchanged). No red: not behavioural; the fixture suites that use it pass. | none (fixture comparisons) | tooling/speckit/test/fixtures/vitest-browser/stubs.mjs installProvider(), stubProject() |
| OP-04 | fixed: the unused `let alive = snapshot` is removed; the grace loop breaks when no snapshot pid is live, as before. No red: not behavioural. | none (refactor) | tooling/speckit/bin/story-bound.mjs endTree() |
