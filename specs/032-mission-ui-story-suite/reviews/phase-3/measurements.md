# Phase 3 measurements (T038; FR-013, SC-004) and the phase checkpoint

Environment: one container, Linux 6.18, 4 CPUs (Intel Xeon 2.10 GHz), Node v22.24.0, pnpm 11.18.0, warm pnpm store;
browser cache named by `PLAYWRIGHT_BROWSERS_PATH` only (`STORY_BROWSER_CACHE` unset), with `chromium-1243` and
`chromium_headless_shell-1243` (Playwright 1.62.1 pins 1234). Times are wall-clock seconds between `date` stamps or
log-file modification times, on an otherwise idle machine. Runner: this phase's green commit
`0c7a2337d3242a4730b6ef2eb4008d1917093647`.

"Cold" in this record is a fresh worktree with an empty `packages/mission-ui/node_modules/.vite` in a container that
had run the suite before (the plan's "warm fresh worktree"); a first run in a fresh container could not be had for
this phase. "Warm" is a second run in the same worktree, with vite's dependency cache filled by the first.

## #203 (operator information)

Issue #203 (the svelte 5.57.1 vs 5.60.2 alignment) is fixed on `main`, merged as `11ebc139`. `main` is not merged
into this branch during the run; it comes in at landing, when the real-tree mission-shell `unit` 2 below should clear.
On this branch the state is unchanged from phase 2:

| Run | Result |
|-----|--------|
| `STORY_TEST_ONLY=mission-shell story-test.sh` on the real tree (the throwaway red commit below, fresh worktree) | **not started (#203)**: exit 2 in 8 s; browser started (pinned 1234, launched 1243, `cause: null`); svelte-check 0, `logic` 0; `unit` 2 with `cause: null`, no file entry, `numTotalTests 0`, unhandled error `Missing "./internal/init-operations" specifier in "svelte" package` |

This is a state, not a time against the 60 s budget (SPEC-4-05).

## Throwaway phase range against the real `packages/mission-ui` (plan D9, FR-013)

A scratch worktree of this branch at the green commit, on a scratch branch that was never pushed and is deleted, with
a scratch feature directory. The range: a scaffold commit adding `packages/mission-ui/src/measure-probe.ts` (`probe()`
returns 0) recorded by `scaffold.sh`; a red commit adding `packages/mission-ui/test/measure-probe.test.ts` (expects 7);
a green commit returning 7. Selection: `mission-ui` (`unit`, `perf`) and `mission-shell` (svelte-check, `logic`;
`unit` not selected, logged `source-only`). Bound: 300 s (`default`).

**Worktree count**: one red commit and a scaffold, so N + 3 = **4** worktrees (red commit, final tests on scaffold,
final tests on base, HEAD); without a scaffold it would be N + 2 (SPEC-4-04).

| Worktree (`tdd-check.sh 1`) | Time | Exit | Note |
|-----------------------------|------|------|------|
| red commit | 45 s | 2 | `unit`'s outcome is not in the log (finding F-1); the run did not reach the bound |
| final tests on base | 323 s | 2 | **includes a run ended at the bound (`timeout`)**: `tdd-check.json` records `mission-ui unit: the run ended at its bound (cause timeout)` |
| final tests on scaffold | 323 s | 2 | **includes a run ended at the bound (`timeout`)**, inferred from the time (bound 300 s plus the rest); the log line is lost (F-1) |
| HEAD | 324 s | 2 | **includes a run ended at the bound (`timeout`)**, inferred as above |
| whole `tdd-check` | 1016 s (16 min 56 s) | status `fail` | **includes three runs ended at the bound** |
| `red.sh 1 phase` on the red commit | 47 s | 2 (not recorded) | as the red-commit worktree |

Every per-worktree figure above includes setup (offline install, about 3 s), mission-shell's svelte-check and `logic`,
the browser start and `perf`. The ones marked "includes a run ended at the bound" are not times of the suite and not
lower bounds against SC-004. `tdd-check`'s counted base exit is 2: `unit` timed out, and `perf` gives 2 on
`missing-package` (`@spec-kitty/*`), which FR-018 does not accept. So on the real tree at this base the throwaway
phase has no usable red or green evidence, as plan "Interface for 031" states.

### The same tree by hand, cold then warm (fresh worktree of the red commit)

`STORY_TEST_ONLY=mission-ui STORY_TEST_RESULT=<file> story-test.sh`, output to a file.

| Figure | Cold (empty `.vite`) | Warm (second run) |
|--------|----------------------|-------------------|
| setup (`story-setup.sh`) | 3 s | (not repeated) |
| mission-ui suite through the runner (browser start, `unit`, `perf`, mapping) | 311 s, exit 2; **includes a run ended at the bound** | 30 s, exit 2 (lower bound) |
| `unit` | **ended at the bound (`timeout`)**: 300 s, source `default`; cause: the cold vite hang on the real tree (`reviews/phase-1/real-tree-run.md`); log `mission-ui: unit: unusable: tool timed out (300 s, default)` | ran; 184 files: 63 exit 0, 1 exit 1 (`measure-probe.test.ts`, the assertion red), 120 exit 2 `missing-package` |
| `perf` | 9 files: 3 exit 0, 6 exit 2 `missing-package` | the same |
| browser start | started, pinned 1234, launched 1243 | the same |

Loaded-file counts (lower bounds while files fail to load): `unit` 64 of 184 (warm; none cold), `perf` 3 of 9.

### Against SC-004's targets

| Target | Figure | Above the target? |
|--------|--------|-------------------|
| mission-ui suite in one warm worktree under 120 s | 30 s (warm, lower bound: 120 of 184 `unit` and 6 of 9 `perf` files did not load) | no, as a lower bound only |
| mission-ui suite in a fresh (vite-cold) worktree | no figure: `unit` ended at the bound (311 s run) | **listed for the phase gate** |
| full `tdd-check` of a mission-ui phase under 10 min | 1016 s, including three runs ended at the bound | **above; listed for the phase gate** |
| mission-shell suite under 60 s | not measured on the real tree: `unit` not started (#203) | state, not a time |

## For the phase gate

- **Runs ended at the bound**: the throwaway `tdd-check`'s base, scaffold and HEAD worktrees (300 s each, default),
  and the cold hand run (300 s, default). Cause: vite's cold dependency scan on the real tree (phase 1
  `real-tree-run.md`; warming vite's cache is follow-up #216). The red-commit worktree ended in 45 s on the same tree,
  so the hang is not certain in every cold worktree; its outcome is not in the log (F-1).
- **The full `tdd-check` of a mission-ui phase** took 16 min 56 s, above the 10-minute target, and gave no usable
  evidence.
- **F-1 (runner defect, not fixed here)**: a flow log keeps only the first 64 KiB of the mission-ui mapping's output.
  The mapper writes the tools' captured output and then its own log lines to a pipe and ends with `process.exit()`,
  which drops what the pipe has not taken (probe: `node -e` writing 200 000 bytes then `process.exit` through a pipe
  delivers 65 536). On the real tree vite's output passes 64 KiB, so every flow log above stops in the `unit` output:
  the lines `mission-ui: unit: unusable: tool timed out`, `unit: exit`, the `perf` lines and the per-file lines are
  lost. The exit code, the result file and `tdd-check.json` are not affected (the counted reason names the timeout).
  The node suite's mapper already ends with `process.exitCode` for this reason; the mission-ui mapper (and the other
  mappers that end with `process.exit`) do not. No task of this phase covers it, and a fix needs its own red test, so
  it is reported, not changed.

## The tooling's own test lists and the red run (plan D10)

| List | Commit | Wall time | Tests |
|------|--------|-----------|-------|
| `pnpm test:scripts` | `0c7a2337` | 145 s (2 min 25 s) | 1815 pass, 0 fail |
| `pnpm test:story-flow` (adds three browser-tool and one gates `tdd-check` fixture flows) | `0c7a2337` | 505 s (8 min 25 s) | 82 pass, 0 fail, 0 skipped |
| the four new fixture flows alone (T033, T034) | working tree of `0c7a2337` | 126 s | 4 pass |
| `red.sh 3 phase` on the red commit `1424986e` (node, contract, cargo, mission-shell) | `1424986e` | 13 min 25 s | exit 1, recorded |

## Phase checkpoint (SC-005, analysis E7)

- `git diff 988b7edf6ff1b38598cd0e47c27e06bf8a5e5868 -- .github/workflows/ci.yml gates/dormant.json` (the mission
  base in `reviews/phase-1/base.sha`) at `0c7a2337`: empty.
- `git grep -nF` over the committed tree at `0c7a2337` for the expanded value of each cache variable:
  - `STORY_BROWSER_CACHE`: unset, so not grepped.
  - `PLAYWRIGHT_BROWSERS_PATH`: set and non-empty, grepped: **5 matches**, none written by this phase. They are in
    `specs/032-mission-ui-story-suite/reviews/plan/round-1/lens-architecture.json` (2),
    `specs/032-mission-ui-story-suite/reviews/plan/round-1/lens-security.json` (2) and
    `specs/014-story-test-ts-suites/reviews/spec/check-3.md` (1), review records of other roles that the implement role
    may not edit. **The checkpoint does not pass on this point; listed for the phase gate.**
- Sync check: in sync. Hygiene: 0 findings.
