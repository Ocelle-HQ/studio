# Phase 2 review round 1: fixes

Red commit: `cc1863cc` (`red.sh 2 fix-1`, recorded, exit 1, log `red-fix-1.log`). Fix commit and tested candidate:
`ba56c1f9`.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| ARCH-001 | fixed: operator option (a). `focusPlan` answers `'content'` for `withinSettings` and returns only `'recorded' \| 'content'` (`FocusTarget`); `'none'` remains only as the `restore` result when nothing was planned. `createFocusReturn.observe` plans the content region when the destination changes inside Settings and keeps the record, so the later close still restores the element focused at entry. Entry from outside moves no focus. T017, the data model's focus return and `handoff-14.md` item 15 are aligned. | `test/logic/settings-focus-plan.test.ts` "settings-internal navigation … sends focus to the content region", "the focus return plans the content region on a section switch" (red on `cc1863cc`: `expected 'none' to be 'content'`); supplementary `test/shell/settings-focus-return.test.ts` "settings-internal navigation sends focus to the content region and keeps the record" | `packages/mission-shell/src/ui/focus-return.ts`; `packages/mission-shell/src/ui/MissionShell.svelte`; `specs/029-shell-settings-tools/tasks.md` T017; `data-model.md` § Focus return; `handoff-14.md` item 15 |
| R1-01 | fixed (note): the planned move no longer rests on microtask order. The new `restoreAfterRender` awaits the view flush (`tick()`), then reads and awaits the frame's `updateComplete` (the update the flush scheduled, in which `hostUpdated` runs `syncDrawer`/`syncFlyout` and focuses the hamburger or toggle), and only then calls `restore()`. MissionShell uses it. The mounted-frame check stays on `handoff-14.md` item 15 (now naming the drawer and flyout cases). | `test/logic/settings-focus-plan.test.ts` "restoreAfterRender …" (red on `cc1863cc`: `restoreAfterRender is not a function`) | `packages/mission-shell/src/ui/focus-return.ts` `restoreAfterRender`; `MissionShell.svelte` |
| R1-02 | no change (note, no required change; #14 runs §§ B and C) | - | - |
| R1-03 | no change (note, no required change) | - | - |

## Checks on `ba56c1f9`

| Command | Result |
|---|---|
| `pnpm --filter @moes-media/mission-shell test:logic` | pass, 31 files, 732 tests |
| `pnpm --filter @moes-media/mission-shell typecheck` | pass, 0 errors, 0 warnings |
| `pnpm lint`, `lint:no-io`, `lint:data-driven`, `lint:styles`, `manifest:check` | pass |
| `pnpm test:scripts` | pass, 1591, 0 fail |
| `npm run hygiene` | pass |
| `test/shell/settings-focus-return.test.ts` with a local-only, uncommitted Vitest config (as in evidence.md: repository root, `resolve.dedupe: ['svelte']`, Playwright `executablePath` set to the installed headless shell) | pass, 15 tests. Supplementary only; the `unit` gate is dormant |
| mounted-shell focus order (frame closes the drawer or flyout, then content focus) | not run: `sk-mission-shell` imports the absent `@spec-kitty/elements`; on `handoff-14.md` item 15 |
