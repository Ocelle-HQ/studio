# Phase 3 review round 1: fixes

Review: `round-1.md` (changes_requested). Red commit `a267d50f` (tests only), recorded by `red.sh 3 fix-1` with exit 1
(`red-commits`, `red-fix-1.log`): the four new cases fail on their verdict-line assertions, because the log read through
a slow pipe is cut at about 64 KiB. Fix commit `f4d4c14b`.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| ARCH-002 | fixed: GATES_MAP, CARGO_MAP, MS_MAP and MU_MAP end with `process.exitCode` instead of `process.exit()`, as NODE_MAP does, so a log of more than 64 KiB read through a slow pipe keeps its tail. The finding's Where also names CARGO_MAP (from spec 014), which has the same defect, so it is fixed and tested too. | `tooling/speckit/test/story-test-exit.test.mjs`: "mission-ui: a large tool output read through a slow pipe ..." (the `unusable: tool timed out (1 s, STORY_BROWSER_TOOL_TIMEOUT)` line, `unit: exit 2`, perf's per-file verdict and exit), "mission-shell: a large unit output ...", "gates: a large verdict line ...", "cargo: a large test output ..." (all tagged ARCH-002) | `tooling/speckit/bin/story-test.sh` (GATES_MAP, CARGO_MAP, MS_MAP, MU_MAP) |
| ARCH-001 | no change (note): the operator overruled it (`architecture-1-decision.md`), and the follow-up is #235 | none | none |
| R1-01 | no change (note; the review requires none): the runner cannot produce a scaffold tool record that has a cause and file entries, so the gap exists only for a hand-made result file | none | none |
| R1-02 | fixed (docs only, so no red test): the `countBase` bullet names `files_exit` and the refusal of a files part of 2 that has no file entry at 2, matching the STORY_TEST_RESULT header in `story-test.sh` | none (non-behavioural) | `specs/032-mission-ui-story-suite/data-model.md` |

## Tested candidate

`f4d4c14b`: `pnpm test:scripts` exit 0 (1819 pass, 0 fail, 0 skipped; 1815 before, plus the four ARCH-002 cases),
`node tooling/speckit/bin/sync-check.mjs` exit 0 (in sync), `npm run hygiene` exit 0 (0 findings). `pnpm test:story-flow`
was not re-run: it covers no file this fix changes.
