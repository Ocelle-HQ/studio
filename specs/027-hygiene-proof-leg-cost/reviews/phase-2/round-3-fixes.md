# Phase 2 review round 3: fixes

Tested candidate: `9d3a53663abba0cdf781103df2bb85ac3f2e867e`. No red commit: OP-03 is a race in a test fixture, not
a behaviour defect of the leg (the round says the leg's behaviour is proven). The original fixture fails only
sometimes, so no red can be shown on it reliably. Following the procedure for weak tests, the test is strengthened in
the fix commit.

The race was reproduced before the fix, and the fix was checked against it, by delaying plant 1 for one second after
it signals plant 0 (a local change only, never committed). With the old fixture the pool test failed every time
(`ended.indexOf(1) < ended.indexOf(0)`). With the new fixture it passed 3 of 3 runs, delay included.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| OP-03 | fixed | none (fixture race; see above). The assertion `plant 1 before plant 0` is unchanged | `scripts/gate-proof/gate-proof.test.mjs` `POOL_GATE`: plant 1 writes its worktree path to `$RUN.dir-1` (written to a temp file, then renamed into place). With `$LATE0` set, plant 0 waits, bounded as before, until `$RUN.dir-1` exists and that worktree's `flag-1.txt` no longer holds `planted`. `runLeg` calls `restorePlant` in the same synchronous step, right after `onRun` has printed plant 1's run line, so plant 0 cannot exit, or be printed, before plant 1. No wall-clock race (plan D9). The `$RUN.done-<id>` marker is removed, as nothing else read it |

Checks on the candidate: `pnpm test:scripts` 1554/1554, 0 skipped, in 4 of 4 full runs; the pool test alone passed
5 of 5; `pnpm hygiene` exit 0; eslint on `scripts/gate-proof` clean.
