# Quickstart: validating mission 029

Prerequisites: mission 030 merged into `main` and `main` merged into this branch (its `src/settings/host-settings.ts`,
`core/late-results.ts`, mission-ui `contract/settings/` and fixtures exist; phase 1's T001 records the landed commit);
`pnpm install`; Playwright Chromium (preinstalled in the cloud container).

## CI-gated checks (must pass on every phase commit)

```sh
pnpm --filter @moes-media/mission-shell test:logic      # routes, controller settings, session, row model, copy, intent table
pnpm --filter @moes-media/mission-shell typecheck       # svelte-check: Screen/Layout widening, intent coverage, entry pins
pnpm lint && pnpm lint:no-io && pnpm lint:data-driven && pnpm lint:styles
pnpm manifest:check                                     # after element or frame changes
pnpm test:scripts                                       # includes check-manifest.test.mjs and settings-story-catalogue.test.mjs
npm run hygiene
```

Expected: all pass. The pre-existing tests pass unchanged except the amendments of research R13, each of FR-004's three kinds (SC-003).
Red evidence for every phase is the `test:logic` set named in the plan's phase table (research R9).

## Supplementary browser checks (dormant gates; run focused and record per phase)

```sh
pnpm --filter @moes-media/mission-shell exec vitest run --project unit test/shell/settings-focus-return.test.ts test/shell/settings-action.test.ts test/shell/settings-sidebar.test.ts
pnpm --filter @moes-media/mission-ui exec vitest run --project unit test/studio-external-tools-screen.*.test.ts
```

These files load no `sk-mission-shell`, no mission-ui root and no `@spec-kitty/*` module. Record the output on the
phase commit (redacted). They are supplementary, never red evidence.

Reported "not run" with the reason "`sk-mission-shell` imports the absent `@spec-kitty/elements`; `unit-tests` gate
dormant; on #14's re-run list" (constitution VIII), never as a pass: the frame-level tier, sidebar-region and
horizontal-scroll checks (SC-007 layout part), the flyout toggle and drawer Escape (US1 AS5, US6), focus restore
through the mounted shell (US1 AS1, AS6), the PropsHost Settings-action case and the mounted-shell External tools
flows.

Stories: `storybook-build` and `visual` are dormant and `pnpm storybook` cannot start (the preview imports the absent
`@spec-kitty/*` packages), so story review and visual baselines are reported "not run". The story matrix is checked by
`scripts/settings-story-catalogue.test.mjs` in `test:scripts`. Phase 2's commit and evidence list the 11 `shell-*`
baselines this mission knowingly invalidates (research R14).

## Diff check (SC-008)

```sh
base=$(git merge-base origin/main HEAD)
git diff --name-only "$base"...HEAD -- contracts/ packages/mission-ui/src/contract/ packages/mission-shell/src/core/host.ts
```

Expected: empty. Run at each phase review and record the output with the real base sha.
