# Phase 8 review round 3: fixes

Red commit `7acebb2` (`red-fix-3.log`, `red-commits` label `fix-3`). Fix commit `9a7c107`. Tested candidate
`9a7c107`: `node --test tooling/speckit/test/profile-scorecard.test.mjs` 28/28, `pnpm test:scripts` 913/913,
`eslint --max-warnings 0` on both changed files clean, `pnpm hygiene` ok, `scope-check.sh implement 67ce206` ok.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| OP-01 | fixed: the amendment-window `log --first-parent` and `show` calls run `bins.git`, the first existing `GIT_LOCATIONS` entry that `cli(argv, { gitBin })` sets, as the repository lookup and the revert scan already did; the header comment names the windows too. No behaviour change: the scorecard is byte-identical with and without a planted git. | `the amendment windows run git from a fixed system location, never a git planted earlier on PATH (phase 8 round 3 OP-01)`; `no case reaches a real git or gh through PATH: ...` | tooling/speckit/bin/profile-scorecard.mjs (`amendmentWindows`, header), tooling/speckit/test/profile-scorecard.test.mjs |

Orchestrator requirement (no scorecard test reaches a real git or gh through PATH), fixed in the same red-then-fix
cycle. The audit found that the refresh cases already all passed `ghBin` (a stub or null), and that no other mode
calls gh. Two paths still went through PATH: the amendment windows (OP-01 above), and the fixtures' own `git()`
helper, which ran `git` from PATH. Now every run of the script (`card`, `cliWith`, `inModule`) has a tripwire `git` and
`gh` first on PATH. Each logs its argv; the git then runs the fixed-location git and the gh exits 1. The last case
runs every mode, refresh both with a stub and with null, and asserts the tripwire log is empty. Before the fix that
log held the amendment-window calls. The helpers also refuse refresh without a passed `ghBin`: `card` never runs
refresh, and `cliWith` requires the `ghBin` key. The fixtures' `git()` helper now runs the first existing
`GIT_LOCATIONS` entry (`REAL_GIT`). The two phase 7 planted-binary cases put their planted binary in front of the
tripwire.

The red/green check gaps are covered by the approvals rows `tdd-gap-phases-2-8` and `tdd-gap-merge-artifact-landing`.
