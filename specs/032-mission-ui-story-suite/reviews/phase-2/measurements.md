# Phase 2 measurements (T027, T031; FR-013, SC-004)

Environment: one container, Linux 6.18, 4 CPUs (Intel Xeon 2.10 GHz), Node v22.24.0, pnpm 11.18.0, warm pnpm store;
browser cache with `chromium-1243` and `chromium_headless_shell-1243` (Playwright 1.62.1 pins 1234). Times are
wall-clock seconds around each command, on an otherwise idle machine.

## T027 probe: the gate self-tests on `main`

`node_modules/.bin/vitest run --config gates/vitest.config.ts` at the repository root. The tree's `gates/` equals
`main` (`d4d06504d6e3bbb146d2767c26196ee2b7ef2790`): no commit of this feature changes `gates/`.

| Files the config includes | Result | Wall time |
|---------------------------|--------|-----------|
| `gates/data-driven.selftest.ts`, `gates/markdown-lint.selftest.ts`, `gates/no-io.selftest.ts` | 3 files pass, 425 tests pass | 21.7 s |

So a phase that changes `gates/**` adds about 22 s to the node suite in each worktree that runs it (the gates tool,
plan D11), and a passing tree gives the tool 0.

## T031: the mission-shell suite with `unit` on the fixture

Tree: `tooling/speckit/test/fixtures/browser-shell-pkg` laid out as `packages/mission-shell` in a fixture checkout with
the workspace's manifests and lockfile, installed offline by `story-setup.sh` (2.5 s), as `story-browser-real.test.mjs`
lays it out. The suite runs through the runner with `STORY_TEST_ONLY=mission-shell` (so `unit` runs). "Cold" is a run
with no `packages/mission-shell/node_modules/.vite`; "warm" is a later run with vite's cache filled.

| Figure | Cold (no `.vite`) | Warm |
|--------|-------------------|------|
| browser start (`story-browser.mjs`: cache lookup, provider chain, per-run directory, launch check) | 0.60-0.66 s (3 runs) | (same; the start has no vite step) |
| `unit` (plain `vitest run --project unit`, with the per-run browser directory) | 1.7 s | 1.6 s, 1.5 s |
| mission-shell suite through the runner (svelte-check, `logic`, browser start, `unit`, mapping) | 4.5 s | 4.9 s, 4.9 s |

Every run gave exit 0 with svelte-check, `logic` and `unit` 0. No figure is above an SC-004 target.

## The real tree: mission-shell `unit` not started (#203)

`STORY_TEST_ONLY=mission-shell STORY_BROWSER_TOOL_TIMEOUT=300 story-test.sh` on this branch (red commit
`d232cd380aa37b286ee1b8201ff22f0fb456fe2a` plus the phase-2 implementation): exit 2 in 10 s.

- The browser starts (`started: true`, pinned 1234, launched 1243, `cause: null`); svelte-check 0; `logic` 0.
- `unit` is 2 and runs no test: `numTotalTests 0`, and the story reporter records the unhandled error
  `Missing "./internal/init-operations" specifier in "svelte" package` (`tools.unit.unhandled`), `cause: null`, no
  file entry. This is #203 as the plan measured it ("Measured on 2026-12-30": `packages/mission-shell` pins `svelte`
  5.57.1 while the root `@sveltejs/vite-plugin-svelte` resolves its peer from the root `svelte` 5.60.2), not the
  runner and not the bound: the run ends on its own well inside 300 s.

So on the real tree a phase whose selection includes `mission-shell:unit` (a change under
`packages/mission-shell/test/**` outside `test/logic/`) gets mission-shell 2 until #203 is fixed; with the transition
flag off, a source-only or shared-input change does not select it (plan D3). This is listed for the phase gate as a
state, not as a time against the 60 s budget (SPEC-4-05).

## The tooling's own test lists (plan D10)

| List | Wall time | Tests |
|------|-----------|-------|
| `pnpm test:scripts` | 2 min 56 s | 1757 pass |
| `pnpm test:story-flow` (adds the mission-shell real-browser and gate self-test fixture cases) | 9 min 14 s | 78 tests (see below) |
| `red.sh 2 phase` on the red commit (node, contract, cargo, mission-shell) | 15 min 11 s | |

Both lists ran on the working tree before the implementation commit. `test:story-flow` there gave 77 pass and 1 fail:
the worktree case (`story-test-worktree.test.mjs`) runs the runner of the committed HEAD (the red commit), which has
no gates tool yet, so it passes only on the implementation commit; the checks on that commit are in the phase report.
