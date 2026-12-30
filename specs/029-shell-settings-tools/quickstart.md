# Quickstart: validating mission 029

Prerequisites: mission 030 merged into the branch base (its `src/settings/host-settings.ts`, `core/late-results.ts`,
mission-ui `contract/settings/` and fixtures exist); `pnpm install`; Playwright Chromium (preinstalled in the cloud
container).

## CI-gated checks (must pass on every phase commit)

```sh
pnpm --filter @moes-media/mission-shell test:logic     # routes, controller settings, session, intent table
pnpm lint && pnpm lint:no-io && pnpm lint:data-driven && pnpm lint:styles
pnpm manifest:check                                     # after element changes
npm run hygiene
```

Expected: all pass; the pre-existing logic tests pass unchanged (SC-003).

## Focused browser checks (dormant gates; run and record per phase)

```sh
pnpm --filter @moes-media/mission-shell exec vitest run --project unit test/shell/settings-*.test.ts
pnpm --filter @moes-media/mission-ui exec vitest run --project unit test/studio-external-tools-screen.*.test.ts test/sk-mission-shell.settings.test.ts
```

Record the output on the phase commit (redacted). A file that cannot run is reported "not run" with the reason, never
as a pass (constitution VIII). `storybook-build` and `visual` stay dormant: stories are reviewed by hand in
`pnpm storybook`; visual baselines are reported "not run".

## Walkthrough (Storybook, `pnpm storybook`)

1. *Shell / Settings / From a mission*: activate Settings in the top bar, open External tools, Appearance, then the
   Settings action again: back on the mission, focus on the control you left from.
2. *Studio external tools screen / Needs attention*: the missing service, the incompatible CLI and the optional CLI
   read differently in text.
3. *Shell / Settings / Desktop editing* (controllable host): Custom → type a path → Test (held) → change the draft →
   release the first answer: the new draft stays untested; Test again → available → Apply → saved.
4. *Shell / Settings / Dashboard*: tab through External tools: no edit, browse, test, apply, reset or rescan control.
5. Resize to 900 and 390 CSS pixels: one sidebar region (flyout, drawer), Escape closes the drawer and returns focus.

## Diff check (SC-008)

```sh
git diff --name-only <base>...HEAD -- contracts/ packages/mission-ui/src/contract/ packages/mission-shell/src/core/host.ts
```

Expected: empty.
