# Phase 4, review round 1 fixes

Tested candidate: `a8b15d7258a207e4f88909fe0a9a66d6e54ba57f` (tooling under `tooling/` and `.specify/` identical to
`07646200`). Checks on it: `pnpm -s hygiene` exit 0 (0 findings, sync-check in sync); `pnpm -s test:scripts` exit 0
(1843 pass, 0 fail, 0 skipped); `pnpm -s test:story-flow` exit 0 (83 pass, 0 fail, 0 skipped).

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | fixed: operator option (b), re-landed red-first. `3413bfc9` removes the vitest/svelte-check workspace-deep classification from `story-test.sh` (`workspaceCandidates`, the bare `Cannot find package` parse, the vite-output, file-level and TS2307 reclassification, their header lines) with the test added beside it in `07646200`; the red commit holds that test alone; the green commit restores `story-test.sh` byte for byte. `red.sh 4 fix-1` recorded exit 1, tests only; `red-fix-1.log` fails only that case (`missing-package` without a module error instead of `module-not-found` with the member's candidates), plus the suite that re-runs `story-test-exit.test.mjs` under a flow environment and reports the same single failure. | `336a60f1` (`red-commits` `fix-1`) | `tooling/speckit/test/story-test-exit.test.mjs` (FR-017 case); `tooling/speckit/bin/story-test.sh` (removed in `3413bfc9`, restored in `a8b15d72`) |
| R1-02 | deferred: note, operator keeps it a note; no change | - | `tooling/speckit/bin/story-suites.mjs` |
| R1-03 | deferred: note, operator keeps it a note; no change | - | `tooling/speckit/bin/story-test.sh` |
| ARCH-001 | deferred: note, operator keeps it a note; no change | - | - |
| ARCH-002 | deferred: note, operator keeps it a note; no change | - | - |
