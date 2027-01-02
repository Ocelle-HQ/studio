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

Expected: all pass. The pre-existing tests pass unchanged except the amendments of research R13, each of one of FR-004's three kinds (SC-003);
030's `test/logic/settings-surface.test.ts` passes unamended (research R2).
Red evidence for every phase is the CI-gated Node tests named in the plan's phase table (mission-shell `test:logic`,
and phase 4's `scripts/check-manifest.test.mjs` in the story tooling's `node` suite; research R9), after the phase's
signatures-only scaffold commit (`scaffold.sh <N>`). `typecheck` also type-checks every supplementary browser test,
since all of them live in `packages/mission-shell/test/shell/`. No phase changes a file in `packages/mission-ui/test/`:
the story tooling runs none of them, so one changed there makes `red.sh` and `tdd-check.sh` unusable (research R9).

## Supplementary browser checks (dormant gates; run focused and record per phase)

```sh
# phase 2
pnpm --filter @moes-media/mission-shell exec vitest run --project unit test/shell/settings-focus-return.test.ts test/shell/settings-action.test.ts test/shell/settings-sidebar.test.ts
# phase 4
pnpm --filter @moes-media/mission-shell exec vitest run --project unit test/shell/studio-external-tools-screen.render.test.ts test/shell/studio-external-tools-screen.states.test.ts test/shell/studio-external-tools-screen.editing.test.ts test/shell/studio-external-tools-screen.a11y.test.ts test/shell/studio-external-tools-screen.events.test.ts
```

These files load no `sk-mission-shell`, no mission-ui root and no `@spec-kitty/*` module, and they do not import
`@ocelle/elements` or `lit` themselves: the component or element under test registers the Ocelle elements it renders,
and the tests assert `customElements.get(<tag>)` is defined (research R6). The Ocelle tokens come from mission-shell's
`test/setup/browser.ts`. The External tools files import the element, its fixtures and its types from
`packages/mission-ui/src/` by relative specifiers (research R9). They are written in the
phase red commits (phases 2 and 4) and run focused there too, so their failing output is recorded as additional red;
record the passing output on the phase head (redacted). They are supplementary, never red evidence counted by
`red.sh`.

Reported "not run" with the reason "`sk-mission-shell` imports the absent `@spec-kitty/elements`; `unit-tests` gate
dormant; on #14's re-run list" (constitution VIII), never as a pass: the frame-level tier, sidebar-region and
horizontal-scroll checks (SC-007 layout part), the flyout toggle and drawer Escape (US1 AS5, US6), focus restore
through the mounted shell (US1 AS1, AS6), the PropsHost Settings-action case and the mounted-shell External tools
flows. The frame tests for the `settings` layout (phase 1), the settings flyout toggle and `focusContent()` (phase 2)
are not written in this mission: `specs/029-shell-settings-tools/handoff-14.md` states them with their assertions for
#14 to write and run (operator option b, plan Complexity Tracking); phases 1 and 2 report them "not run" with the same
reason.

The External tools element's dashboard tab-through (SC-004: 0 focusable mutating or probing controls) runs in
mission-shell's `test/shell/studio-external-tools-screen.a11y.test.ts`; its measurement in the dashboard stories is reported "not run" with
the story reason below.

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
