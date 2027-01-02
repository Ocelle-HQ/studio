# Quickstart (032)

1. Install dependencies (`pnpm install --frozen-lockfile`) and make sure a Playwright browser cache exists, named by
   `STORY_BROWSER_CACHE` or, as its only default, `PLAYWRIGHT_BROWSERS_PATH`. With neither set, the browser suites
   are 2.
2. Hand run of the browser suites: `STORY_TEST_ONLY=mission-ui tooling/speckit/bin/story-test.sh`. Expect a
   `browser: pinned …, launched …` line. On `main` before 031 the suite exits 2: every file that fails to load is 2
   naming `@spec-kitty/…`, and files that load may pass. A hand run runs mission-shell's `unit` project only when
   asked (`STORY_TEST_ONLY=mission-shell` or `STORY_TEST_SUITES=mission-shell`) and logs that it left it out
   otherwise; that project is 2 until #203 lands. Each browser tool run is bounded (`browser tool bound: 300 s
   (default)`; set `STORY_BROWSER_TOOL_TIMEOUT` to 1-3600 seconds for another bound). In a worktree whose
   `packages/mission-ui/node_modules/.vite` is empty, `unit` on the real tree does not end (before 031; whether 031's
   import removal clears it is unproven), so it is ended at the bound and logged `mission-ui: unit: unusable: tool
   timed out (300 s, default)`, exit 2 (plan D12). Usable mission-ui evidence needs a warm vite cache; warming it in
   the runner is follow-up issue #216 (plan "Interface for 031"). Interrupting the run (Ctrl-C) also ends the
   browser tool's processes.
3. Selection for a range: `node tooling/speckit/bin/story-suites.mjs --from <base> --to <head>`; check `browser`,
   `browser_not_selected` and `gates`. The transition flag `BROWSER_SELECTS_SOURCE` in that file is `false` until
   031's phase 1 flips it.
4. Tooling tests: `pnpm run test:scripts` (CI's set) and `pnpm run test:story-flow` (real browser fixtures; needs the
   cache). The node suite of a flow run runs the real-browser fixture tests too, so node-suite flow runs in every lane
   need the cache; without it those tests fail and the node suite is not green.
