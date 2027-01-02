# Phase 4 measurements (T044; plan D10) and the phase checkpoint

Environment: one container, Linux 6.18, 4 CPUs (Intel Xeon 2.10 GHz), Node v22.24.0, pnpm 11.18.0, warm pnpm store.
Times are wall-clock seconds between `date` stamps, run one after the other on an otherwise idle machine. Runner and
tree: this phase's implementation commit `07646200` (the commands ran on it, with no other change in the working tree).

## Test lists

| Command | Commit | Time | Result |
|---------|--------|------|--------|
| `pnpm test:scripts` | `07646200` | 158 s (2 min 38 s) | 1843 pass, 0 fail |
| `pnpm test:story-flow` (adds one whole `tdd-check` run of the workspace-deep Node case) | `07646200` | 495 s (8 min 15 s) | 83 pass, 0 fail, 0 skipped |
| `pnpm hygiene` (sync-check and hygiene) | `07646200` | 16 s | pass |

Against phase 3's implementation commit (`0c7a2337`: `test:scripts` 145 s with 1815 tests, `test:story-flow` 505 s with
82 tests): this phase adds 24 tests to `test:scripts` (23 in `tdd-check.test.mjs`: the FR-017 `moduleRed` cases on
recorded results and the two stub-runner `tdd-check` cases; one in `story-test-exit.test.mjs`) and one fixture flow
to `test:story-flow`; the other 4 of the 28 came between the two commits (phase 3's fix round). The differences in
time are within the run-to-run spread on this machine.

## Red run

| Command | Commit | Time | Result |
|---------|--------|------|--------|
| `red.sh 4 phase` (node, contract, cargo, mission-shell: `tooling/speckit/` is a shared input) | `7078245c` | 13 min 34 s | exit 1, recorded; the 24 new tests fail, every other test passes |

The red commit was amended once before this run (two stub `tdd-check` cases recorded no result for the other suites
that a changed `pnpm-workspace.yaml` selects, and one refused case passed `undefined` where it meant no members); the
first `red.sh` run, on the unamended commit, took 13 min 16 s and was discarded with its records.
