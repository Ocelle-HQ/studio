# Phase 1, review round 1 fixes

Tested candidate: `cc997e0886031ec489593f0b375563eb7134e8cf`. Red commit: `f17030e` (`fix-1`, log `red-fix-1.log`,
exit 1, only the new R1-01 test fails, with `exit 1 expected, problems: []`).

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | fixed | `op 019 R1-01: a staged git mv of round-2.md to round-2-old.md makes the phase invalid` (red commit `f17030e`) | `tooling/speckit/extensions/story/scripts/common.sh` and `.specify/extensions/story/scripts/common.sh`, `story_review_integrity`: a porcelain line is split into its source and destination (`XY <src> -> <dst>`) and reported when either base name is `round-<digits>.md`. A second test pins that a staged rename between two non-round names (`round-1-fixes.md` to `round-1-notes.md`) stays approved. |
| R1-02 | fixed | none in the red commit (note, not blocking): `op 019 R1-02: an unstaged deletion of round-2.md is reported as "D <path>"`, added with the fix; it fails on `f17030e` and passes on the candidate | Same loop: the message prints `${line# }`, so it reads `uncommitted change to a review file: D <path>` as at base (FR-002). |
| R1-03 | fixed | none (the behaviour already held; test-only pin): `op 019 R1-03: a commit that edits both round-1-fixes.md and round-1.md makes the phase invalid` | `tooling/speckit/test/verdict.test.mjs` |

## Checks run on the candidate

| Command | Result |
|---|---|
| `node --test tooling/speckit/test/verdict.test.mjs` | 14 tests, 14 pass |
| `cmp` of the two `common.sh` copies | identical |
| `node tooling/speckit/bin/sync-check.mjs` | in sync |
| `pnpm hygiene` | 0 findings |
| `pnpm test:scripts` | 1643 tests, 1643 pass, 0 fail |
