# Quickstart: see and check the Rules screens

Run `pnpm install --frozen-lockfile --ignore-scripts` once.

```bash
pnpm --filter @ocelle/studio-rules gallery        # the stories, on 127.0.0.1; ?theme=dark for dark
pnpm --filter @ocelle/studio-rules check          # types, logic tests, browser tests
pnpm manifest:check                               # both packages, both prefixes
pnpm lint && pnpm lint:styles && pnpm lint:no-io && pnpm lint:data-driven
npm run hygiene
```

If Playwright's own browser is not installed, name another Chromium: `STUDIO_CHROMIUM=/path/to/chromium pnpm …`. Without
any browser the browser tests fail; they do not skip.

The story flow's suite for this package, and the proof of its gate (commit first: the proof restores from `HEAD`):

```bash
STORY_TEST_ONLY=studio-rules bash tooling/speckit/bin/story-test.sh
node scripts/gate-proof.mjs leg --gate studio-rules --out proof-output/fragments
```

## By hand

1. Story `mosaic-waiting`: Tab to the first tile, Enter, read, Tab to "Approve", Enter. The gallery lists the two
   events: `studio-rules-open-item` and `studio-rule-approve`. The second names the state that was shown.
2. Story `fixture-zero-width-space`: the warning is above the text and the mark is in it. Select the text, copy it,
   paste it into a tool that shows characters: it equals the fixture.
3. Story `waiting-changed`: no answer is offered until "Go on with the new state".
4. Story `fixture-direction-override`: the words stand in the order of the fixture, and the mark is where the character
   is.

## What must not have changed

```bash
git diff --name-only origin/main...HEAD -- crates apps/desktop apps/dashboard packages/mission-shell \
  packages/mission-ui gates/dormant.json Cargo.toml Cargo.lock ':(glob)**/Cargo.toml'     # prints nothing
```

This is run once, at the final commit. Its output and the commit are recorded in the evidence of phase 6 (SC-009). It is
not a test in CI, which has no `origin/main` to compare with.

## What is not checked

The shared type check, Storybook, unit tests and visual gates are dormant. They did not run and count as nothing. There
is no pixel comparison for these screens until the `visual` gate returns with their stories (plan D11). The bytes of the
browser that CI downloads are not checked (plan D10).
