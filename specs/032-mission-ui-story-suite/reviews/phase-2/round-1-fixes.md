# Phase 2 review round 1: fixes

Tested candidate: `ddb50a8a6fd2be426e845135c496e18cd7cf8196`. Red commit: `9e4e34dc5af04e9b96b38a077b2349f1bb7b440f`
(`red-commits` label `fix-1`, `red-fix-1.log`; `red.sh 2 fix-1` exit 1, tests only, recorded). The new tests fail on
their assertions: `countBase` gave exit 1 for the `files: {}` and no-`files` shapes, and the node entry had no
`files_exit`.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | fixed | `tooling/speckit/test/tdd-check.test.mjs`: `countBase (D11, R1-01): node files part 2 with no file at 2, ...` for `files: {}`, no `files`, and both with `files_exit: 2` (node exit 2, gates 2, only `node.gates` accepted: stays 2 with the reason `node: the files part gave 2 with no file that gave 2`); `a files part recorded as 2 whose file entries gave no 2 is refused even with node accepted`; guards for a recorded files part of 0 or 1 (counts 1) and for mission-shell (tools only, judged per tool). `tooling/speckit/test/story-test-exit.test.mjs`: `gates (R1-01): node files N and gates M record the files part's own exit N as files_exit` (four cases) and `gates (R1-01): no node file ran and gates 0 record the files part as 2 (files_exit 2, files {}), the suite 2` | `tooling/speckit/bin/story-test.sh` GATES_MAP writes `files_exit` (the node mapper's own exit; 2 when the node entry is missing or unreadable) beside `tools.gates`. `tooling/speckit/bin/story-suites.mjs` `countBase`: every suite with tools other than mission-shell and mission-ui (`TOOLS_ONLY`) has a files part; its exit is `files_exit`, else the worst file entry, else 2 (not known to be 0 or 1). A files part of 2 with no file entry at 2 is refused with a reason and is never covered by a tool verdict; an unusable `files_exit` is refused too |
| R1-02 | deferred: note, no implementer change; the operator decides at the phase gate (#203) | - | - |
| R1-03 | deferred: note, no change now; the cases can move back once #203 is fixed | - | - |

Checks on the candidate `ddb50a8a`: `pnpm test:scripts` exit 0 (1769 pass, 0 fail); `pnpm test:story-flow` exit 0
(78 pass, 0 fail); `pnpm hygiene` exit 0 (in sync, 0 findings). No test written before this round was changed.
