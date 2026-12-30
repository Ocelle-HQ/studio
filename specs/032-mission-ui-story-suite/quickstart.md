# Quickstart (032)

1. Install dependencies (`pnpm install --frozen-lockfile`) and make sure a Playwright browser cache exists
   (`STORY_BROWSER_CACHE` or `PLAYWRIGHT_BROWSERS_PATH`).
2. Hand run of the browser suites: `STORY_TEST_ONLY=mission-ui tooling/speckit/bin/story-test.sh`. Expect a
   `browser: pinned …, launched …` line. On `main` before 031 the suite exits 2 naming `@spec-kitty/…`.
3. Selection for a range: `node tooling/speckit/bin/story-suites.mjs --from <base> --to <head>`; check `browser` and
   `browser_not_selected`.
4. Tooling tests: `pnpm run test:scripts` (CI's set) and `pnpm run test:story-flow` (real browser fixtures; needs the
   cache).
