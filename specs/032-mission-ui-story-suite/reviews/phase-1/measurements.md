# Phase 1 measurements (T017; FR-013, SC-004)

Environment: one container, Linux 6.18, 4 CPUs (Intel Xeon 2.10 GHz), Node v22.24.0, pnpm 11.18.0, warm pnpm store;
browser cache with `chromium-1243` and `chromium_headless_shell-1243` (Playwright 1.62.1 pins 1234). Tree: the real
`packages/mission-ui` at the mission's base `988b7edf6ff1b38598cd0e47c27e06bf8a5e5868`, in a fresh worktree installed
by `story-setup.sh`. Times are wall-clock seconds from `date` around each command, on an otherwise idle machine.

Every figure is a **lower bound**: on this tree 120 of 183 `unit` files and 6 of 9 `perf` files do not load (2,
`missing-package`, `@spec-kitty/*`; see `real-tree-run.md`), so the loaded file count is 63 for `unit` and 3 for
`perf`. "Cold" here is the first run with an empty `packages/mission-ui/node_modules/.vite` (a cold container could not
be had for this phase); "warm" is a run with vite's dependency cache filled by an earlier run in the same worktree.

| Figure | Cold (empty `.vite`) | Warm |
|--------|----------------------|------|
| browser start (`story-browser.mjs`: cache lookup, provider chain, per-run directory, launch check) | 0.52 s | 0.50-0.53 s (3 runs) |
| vite pre-bundle | none: the dependency scan fails on `@spec-kitty/*` and pre-bundling is skipped; vite optimises `lit`, `lit/*`, `markdown-it` and `yaml` during the run and reloads the page | none (cache filled) |
| `unit` (plain `vitest run --project unit`) | **does not end** (3 of 3 runs; see `real-tree-run.md`) | 17.6 s, 17.8 s |
| `perf` (plain `vitest run --project perf`) | 9.5 s | 7.9 s, 7.9 s |
| mission-ui suite through the runner (browser start, `unit`, `perf`, mapping) | **does not end** (`unit` hangs) | 27.2 s, 27.5 s |

SC-004 (targets, not the pass condition): mission-ui `unit` and `perf` together under 120 s in one warm worktree.
Above a target, for the phase gate: **the cold `unit` run never ends**, so a fresh flow worktree (vite-cold by plan
D6) has no finite figure; a full `tdd-check` of a mission-ui phase on the real tree cannot finish under 10 minutes
until this is settled. With a filled cache the suite takes 27.5 s, below the target; that figure is not the plan's
"warm fresh worktree" (which also starts with an empty `.vite`) and is a lower bound.

## Fix round 1 (T017c): the cold suite with the bound (plan D9, D12)

| Figure | Cold (empty `.vite`), default bound 300 s |
|--------|-------------------------------------------|
| mission-ui suite through the runner (browser start, `unit` ended at the bound, `perf`, mapping) | 313 s, exit 2; **includes a run ended at the bound** |

This figure is not a time of the suite and not a lower bound against SC-004: 300 s of it is the bound on a `unit` run
that does not end (`real-tree-run.md`, "Fix round 1"), and the other ~13 s are the browser start, the kill sequence,
`perf` and the mapping. It is listed for the phase gate only. A fresh flow worktree on the real tree at this base
pays it per worktree that selects mission-ui, and gets `mission-ui.unit` 2 `timeout`, not usable evidence (plan
"Interface for 031"; vite warm-up is follow-up issue #216).

## The tooling's own test lists (plan D10)

| List | Wall time | Tests |
|------|-----------|-------|
| `pnpm test:scripts` (adds `story-browser.test.mjs`) | 1 min 53 s | 1662 pass |
| `pnpm test:story-flow` (adds `story-browser-real.test.mjs`) | 7 min 33 s | 73 pass |
| `story-browser-real.test.mjs` alone: 7 hand-run cases | 38.5 s | |
| `story-browser-real.test.mjs` alone: 2 red.sh + tdd-check fixture flows | 67.4 s | |
| `red.sh 1 phase` on the red commit (node, contract, cargo, mission-shell) | 11 min 30 s | |
| fix 1: `pnpm test:scripts` (adds `story-bound.test.mjs`) | 2 min 17 s | 1687 pass |
| fix 1: `pnpm test:story-flow` | 8 min 59 s | 73 pass |
| fix 1: `red.sh 1 fix-1` on the red commit (node, contract, cargo, mission-shell) | 13 min 17 s | |
