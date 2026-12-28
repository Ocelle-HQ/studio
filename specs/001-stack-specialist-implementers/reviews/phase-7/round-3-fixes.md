# Phase 7 review round 3: fixes

Red commit `efe5325` (`red-fix-3.log`, `red-commits` label `fix-3`). Fix commit `d2b3f87`. Tested candidate
`d2b3f87`: `node --test tooling/speckit/test/*.test.mjs` 390/390, `npm run test:scripts` 911/911, `npm run hygiene`
in sync with 0 findings.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| OP-01 | fixed | none: not behavioural. The default sort and the explicit code-unit compare give the same order, so no test can observe the change; the existing sorted-keys assertions of `write` and `squash` keep passing | tooling/speckit/bin/landing-record.mjs (`byCodeUnit`, `sorted`) |
| OP-02 | fixed | `every git the script runs comes from a fixed system location, never a git planted earlier on PATH` (`start`, `write` and `squash` with a planted failing git first on PATH) and `without a git in the fixed system locations the script refuses cleanly and writes nothing` (exit 1, `git not found in /usr/bin, /usr/local/bin, /opt/homebrew/bin, /bin`) | tooling/speckit/bin/landing-record.mjs (`GIT_LOCATIONS` imported from route-implementer.mjs, `requireGit`, exported `cli`, main-module guard), tooling/speckit/test/landing-record.test.mjs |
| OP-03 | fixed | `the repository lookup and the revert scan run git from a fixed system location, never a git planted earlier on PATH` (a logging git first on PATH sees neither call; same measurement), `without a git in the fixed system locations the scorecard refuses cleanly`, `refresh never runs a gh planted on PATH: without a gh in the fixed locations every source is unread` | tooling/speckit/bin/profile-scorecard.mjs (`GIT_LOCATIONS` from route-implementer.mjs, `GH_LOCATIONS` = `/usr/bin/gh`, `/usr/local/bin/gh`, `/opt/homebrew/bin/gh`, documented in its header and in docs/development-workflow.md; exported `cli`), tooling/speckit/test/profile-scorecard.test.mjs |
| OP-04 | fixed | `the frontmatter line regex matches exactly the lines and groups it matched before, and in linear time` (an 18-line table pinning today's matches and groups, and a 100 000-blank adversarial line under 500 ms; the old regex took about 4.7 s) | tooling/speckit/bin/profile-scorecard.mjs (`FRONTMATTER_LINE`), tooling/speckit/test/profile-scorecard.test.mjs |

Notes:
- A missing gh is not a refusal: as before, when gh cannot run, every queried SHA is recorded `{"read": false}`
  (contracts/scorecard-cli.md). A missing git is a refusal (exit 1) in both scripts.
- The refresh tests now pass their stub gh to the exported `cli` instead of planting it on PATH; their assertions are
  unchanged. contracts/scorecard-cli.md still says the test puts the stub "on `PATH`"; that wording is not changed
  here and is left to the planner.
- profile-scorecard.mjs `amendmentWindows` (the two git calls of phase 8's operator round) is unchanged.
- The red log also shows the three yaml-dependent hygiene tests failing (`cargo-pins`, `operator-id`,
  `rust-toolchain`), the environment covered by tdd-gap-phases-2-8, not a defect of this phase.
