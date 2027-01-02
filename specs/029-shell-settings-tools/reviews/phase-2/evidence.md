# Phase 2 evidence: Settings frame, action and sidebar

Phase base: `29f7a9d46230ccd89843c108c5643ee9b972a45f` (`base.sha`, phase 1 approved). Scaffold: `b3d0deed`
(`scaffold.sh 2`: `recorded` true, `tests_touched` false). Red commit: `e8c63b77`. Implementation: `e569a846`.

## T019: red

`red.sh 2 phase` on `e8c63b77`: `tests_only` true, `red` true, `recorded` true, exit 1 (`red-phase.log`). The run set
was all four suites, because the phase range holds the lockfile (the scaffold's two workspace dependencies); node,
contract and cargo exit 0, mission-shell exits 1:

- logic: `settings-sidebar-model.test.ts`, `settings-focus-plan.test.ts` and `settings-overlays.test.ts` exit 1. The
  overlay tests fail on their assertions (the drawer and the flyout stay open: `expected { drawerOpen: true, flyoutOpen:
  true } to deeply equal { drawerOpen: false, flyoutOpen: false }`); the model and plan tests fail on the scaffold's
  `not implemented` throws (`settingsSidebarOf`, `focusPlan`), the allowed scaffold form. No module, syntax or setup
  error; every other logic file exits 0.
- svelte-check: the three supplementary files are red by test-located diagnostics only: `settings-action.test.ts`
  and `settings-sidebar.test.ts` TS2353 (their `ComponentProps<typeof …>` literals name props the empty scaffold
  components do not declare), `settings-focus-return.test.ts` TS2305 (`createFocusReturn`, `deepActiveElement`,
  `isFocusable`, `FocusSnapshot` are not scaffolded). No diagnostic outside `packages/mission-shell/test/`.

Additional red (supplementary, not recorded by `red.sh`): the three T023 files run focused on the red commit's tree:
24 tests, 24 failed (`settings-focus-return.test.ts` fails to import `createFocusReturn`; the action and sidebar
files fail on their assertions: `customElements.get(...)` undefined, no `ocelle-button` or `nav` rendered). How they
were run: see "Supplementary browser run" below.

The commit changes no file in `packages/mission-ui/test/` (`git diff --name-only 29f7a9d4..HEAD --
packages/mission-ui/test` is empty). The frame tests of the settings flyout toggle and `focusContent()` are not
written here: they are `handoff-14.md` §§ B and C (operator option b, plan Complexity Tracking).

## T025: checks on the phase head

Tested candidate: `e569a846` (`feat(029-shell-settings-tools): phase 2 — settings frame, action and sidebar`).

| Check (quickstart, CI-gated) | Result on `e569a846` |
|---|---|
| `pnpm --filter @moes-media/mission-shell test:logic` | pass: 31 files, 728 tests (030's `settings-surface.test.ts` unamended and passing) |
| `pnpm --filter @moes-media/mission-shell typecheck` | pass: 0 errors, 0 warnings (the three supplementary files type-check) |
| `pnpm lint` | pass |
| `pnpm lint:no-io` | pass |
| `pnpm lint:data-driven` | pass |
| `pnpm lint:styles` | pass |
| `pnpm manifest:check` | pass (manifest gate ok; `elements.d.ts` current) |
| `pnpm test:scripts` | pass: 1591 tests (with `scripts/settings-story-catalogue.test.mjs`, 5 tests) |
| `npm run hygiene` | pass: 0 findings |

SC-008 diff (quickstart § Diff check): merge base with `origin/main` `650f6fc8a14ddf4d0241255f8a35c1b4977e75a1`;
`git diff --name-only 650f6fc8a14ddf4d0241255f8a35c1b4977e75a1...HEAD -- contracts/ packages/mission-ui/src/contract/
packages/mission-shell/src/core/host.ts` prints nothing (empty, as expected).

No pre-existing test changed in this phase.

## Supplementary browser run (T023; not red evidence)

Quickstart's phase 2 command, `pnpm --filter @moes-media/mission-shell exec vitest run --project unit
test/shell/settings-focus-return.test.ts test/shell/settings-action.test.ts test/shell/settings-sidebar.test.ts`, does
not start in this container, for a reason outside this mission (it fails before any test file is loaded, in
resolving `svelte`, which this phase does not change): the `unit` project
compiles the Svelte components with the root's `@sveltejs/vite-plugin-svelte` and its svelte 5.60.2 compiler, whose
output imports `svelte/internal/init-operations`, while mission-shell resolves its own peer pin svelte 5.57.1, which
has no such export (`Error: Missing "./internal/init-operations" specifier in "svelte" package`, no test runs); and
the installed Playwright browser build (1243) differs from the one Playwright 1.62.1 asks for (1234). So the command
as written is reported **not run**.

The same three files were run instead with a local-only Vitest config (not committed): the same `unit` project
settings and setup file, run from the repository root with `resolve.dedupe: ['svelte']` (so the runtime is the
compiler's svelte 5.60.2) and Playwright's `executablePath` set to the installed headless shell. Results:

- on the red commit's tree: 3 files, 24 tests, 24 failed (above);
- on `e569a846`: 3 files, 39 tests, 39 passed: `settings-focus-return.test.ts` 15 (deep active element through two
  shadow levels, focusability, record on entry, restore on the return, removed, hidden, other destination, deep link,
  settings-internal navigation moves no focus, used once, new token, dropped on a client swap, shadow-root restore),
  `settings-action.test.ts` 9 (registration, name "Settings", `aria-pressed` false and true, mounted only when offered,
  Tab then Enter, Space, click, focus outline light and dark), `settings-sidebar.test.ts` 15 (registration, one
  `nav` "Settings" in `sidebar-section`, two lists labelled by level-2 headings, live offer, pending offer, names and
  `#/` hrefs with the back link last, "Back to projects", `aria-current` on the current item only, Enter on an item
  navigates to the canonical destination with the page URL unchanged, Enter on the back link closes, Tab order, the
  current item's inline-start border and a focused link's outline, light and dark).

## Not run

With the reason "`sk-mission-shell` imports the absent `@spec-kitty/elements`; `unit-tests` gate dormant; on #14's
re-run list" (`handoff-14.md` items 12 to 16):

- the frame tiers, one sidebar region and no horizontal scroll at 1280, 900 and 390 CSS pixels (SC-007 layout part);
- the flyout toggle and drawer Escape in the mounted shell (US1 AS5, US6 AS2 and AS3);
- drawer and flyout closing on settings navigation in the rendered frame (the controller part is
  `settings-overlays.test.ts`, which passes);
- focus restore through the mounted shell (US1 AS1, AS6; the decision is `settings-focus-plan.test.ts`, the DOM part
  the supplementary `settings-focus-return.test.ts`);
- the PropsHost Settings-action case;
- the frame tests of the settings flyout toggle and `focusContent()` (`handoff-14.md` §§ B and C, items 5 to 11): not
  written in this mission (operator option b); the frame diff of T021 is for the phase review to read against those
  sections.

Story review and visual baselines: not run ("`storybook-build` and `visual` dormant; `pnpm storybook` cannot start").
The catalogue of SET-S-20 to SET-S-25 is checked by `scripts/settings-story-catalogue.test.mjs`, which passes.

This "not run" list is the one `handoff-14.md` already holds; it goes to the orchestrator for #14's re-run list (the
lane cannot write to GitHub).

## Baselines knowingly invalidated (research R14)

The 11 `shell-*` baselines in `apps/storybook/tests/visual/__snapshots__/`, to refresh deliberately when the `visual`
gate returns: `shell-layouts--dashboard-project-1280`, `shell-layouts--mission-artifact-1280`,
`shell-layouts--mission-pipeline-1280`, `shell-layouts--picker-projects-1280`, `shell-layouts--project-missions-1280`,
`shell-layouts--project-ops-1280`, `shell-connection-banners--connecting-1280`,
`shell-connection-banners--contract-mismatch-1280`, `shell-connection-banners--live-updates-off-1280`,
`shell-connection-banners--reconnecting-1280`, `shell-connection-banners--service-missing-1280`. The 43
`mission-shell--*` baselines are expected unchanged. Note for that refresh: those 11 stories pass no settings host, so
the settings session resolves no capability and the Settings action is not mounted (FR-008); they may come out
unchanged. The list stands as R14 states it, so the comparison on reactivation is deliberate either way.

## Note for #14's migration

The settings flyout toggle is an `ocelle-button` inside a frame whose other controls are still `sk-button` (research
R6); #14's move to `ocelle-app-shell` removes the mixed state.

## Notes for the review

- `focusPlan` takes an optional `withinSettings` and answers `'none'` for it, beside the data model's two answers:
  T017 asks for "nothing on settings-internal navigation" and `handoff-14.md` item 15 for "settings-internal
  navigation moves no focus". Research R5 says focus goes to the main content region on a section switch; the
  implementation follows the tasks and the hand-off (a section switch moves no focus from the view; when the flyout or
  drawer closes on it, the frame's own overlay focus rule applies).
- `src/controller/snapshot.ts` (named in T020) needed no change: the overlay closing lives in the controller's
  `show()`, and the snapshot already carries `drawerOpen` and `flyoutOpen`.
- `src/ui/copy.ts` (not in the Touches list) gains the sidebar's and the action's words ("Settings", "Application",
  "Project", "Back to missions", "Back to projects"), as phase 1 did for the section names.
- `SettingsSidebar.svelte` also registers `@ocelle/elements/ocelle-section-header.js`: each group heading is an `h2`
  in an `ocelle-section-header` (eyebrow variant), so the heading is drawn by the library, not by project CSS
  (constitution V). Its layout CSS uses `--sk-space-*` tokens like the rest of the shell (stylelint's token rule).
- `src/generated/elements.d.ts` did not change on regeneration: it types properties and events, not methods; the
  public `focusContent()` is in `custom-elements.json` and typed through `SkMissionShell`, which
  `MissionShell.svelte` calls without a cast.
- The frame stops the toggle's own `ocelle-button-activate` event at the toggle, so the frame dispatches no new event
  type (`handoff-14.md` item 9); its capture-click rule for the current icon skips layout `settings`, where the toggle
  handles its own activation.
