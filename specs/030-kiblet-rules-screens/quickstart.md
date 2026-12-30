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

## By hand

1. Story "Mosaic, five waiting": Tab to the first tile, Enter, read, Tab to "Approve", Enter. The gallery lists the two
   events: `studio-rules-open-item` and `studio-rule-approve`.
2. Story "Zero-width space": the warning is above the text and the mark is in it. Select the text, copy it, paste it into
   a tool that shows characters: it equals the fixture.
3. Story "Changed while open": no answer is offered until "Go on with the new state".

## What must not have changed

```bash
git diff --name-only origin/main...HEAD -- crates apps/desktop apps/dashboard packages/mission-shell packages/mission-ui \
  Cargo.toml Cargo.lock ':(glob)**/Cargo.toml'     # prints nothing
```

## What is not checked

The shared type check, Storybook, unit tests and visual gates are dormant. They did not run and count as nothing. There
is no pixel comparison for these screens (plan D11).
