---
phase: 2
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 29f7a9d46230ccd89843c108c5643ee9b972a45f
head: 16a2fa11436d8516c4835dc17917dfa1905f078a
tdd_check: pass
lenses: [svelte, lit, a11y, visual]
architecture_receipt: architecture-1.json
architecture_digest: sha256:6546504e63874f1ca8b050f0cc0d219304da6575ac5bd68ace345cdfeeb9ce06
---

# Phase 2 review, round 1

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| ARCH-001 | blocking | contract-fidelity | architecture | packages/mission-shell/src/ui/focus-return.ts:22 | (Andy) Focus on a settings section switch contradicts the approved design. Research R5 and the PLAN-A11Y-1-001 resolution say focus goes to the main content region on a section switch. The phase does the opposite: `focusPlan` answers `'none'` for `withinSettings`, a third answer the data model's `focusPlan` does not have, and MissionShell moves no focus. When the controller closes the drawer or flyout, the frame's default overlay focus applies instead (`syncDrawer` focuses the hamburger, `syncFlyout` the settings toggle when focus is lost). T017 and `handoff-14.md` item 15 support the code, so the approved artifacts disagree. Operator decision (architecture-1-decision.md): **remediate**, option (a). | (Andy, option (a) as the operator chose) A section switch inside Settings moves focus to the main content region (R5, PLAN-A11Y-1-001): change `focusPlan`, the view and `settings-focus-plan.test.ts` test-first; align T017 and the data model, and correct `handoff-14.md` item 15. |
| R1-01 | note | a11y | a11y | packages/mission-ui/src/elements/sk-mission-shell/shell-overlays.ts:286-288 | Input for the ARCH-001 fix. When the controller closes the drawer on a settings navigation, `syncDrawer` closes the dialog with `drawerFocus` still `'hamburger'` and focuses the hamburger in Lit's update. The view's planned move runs after `tick()` (MissionShell.svelte:58-61). With option (a), the content focus has to land after the frame's hamburger focus at the mobile tier, and after the toggle focus at the collapsed tier (`syncFlyout`, shell-overlays.ts:406-408). That depends on microtask order between Svelte's flush and Lit's update, and no running test checks it (`handoff-14.md` items 13 to 15 are not run). | Consider this when fixing ARCH-001. For example, plan the move as `'content'` and check it in the focused DOM test. Or record that the order rests on the frame's re-run list. |
| R1-02 | note | test-quality | lit | packages/mission-ui/src/elements/sk-mission-shell/shell-parts.ts:223-241; sk-mission-shell.ts:537-556 | The frame changes of T021 have no test in this mission: the toggle, its `aria-expanded`/`aria-controls`, the `sk-toggle-flyout` reuse and the public `focusContent()`. This is the operator's Complexity Tracking exception (option b; `handoff-14.md` §§ B, C). I read the diff against items 5 to 11: the toggle renders only in layout `settings` at the collapsed tier, as an `ocelle-button` named "Settings sections". The frame registers it. `aria-expanded` follows `flyoutOpen`. `aria-controls` is set in `updated()`. Activation goes through `setFlyout` with the existing event. Its own `ocelle-button-activate` is stopped. `currentIcon()` returns the toggle, so the Escape, outside-click and focus-out rules treat it as the trigger. The flyout has id `shell-flyout`. `focusContent()` is public. I found no divergence. | None in this phase; #14 runs §§ B and C. |
| R1-03 | note | visual | visual | packages/mission-shell/src/stories/settings.stories.ts | SET-S-20 to SET-S-25 exist, one story each, and their catalogue is checked by `scripts/settings-story-catalogue.test.mjs` (passes). Story review and baselines are not run (`storybook-build`/`visual` dormant; operator exception, `handoff-14.md` item 19). The 11 invalidated `shell-*` baselines are listed in evidence.md. | None in this phase. |

## Contract fidelity

- **Overlay closing (R5 "Settings navigation closes the overlay", data-model Transitions):** `shell-controller.ts:642-647` sets
  `drawerOpen`/`flyoutOpen` false whenever the next or previous destination is Settings. That covers entry, section
  change, close, Back and a host route, and `settings-overlays.test.ts` covers each. Navigation between two non-settings
  destinations and a client swap leave the overlays to the frame, also tested. Matches.
- **Focus return (FR-005, FR-032, R5):** `createFocusReturn` records the deep active element when a new return token
  appears, synchronously in `controller.subscribe` before the DOM changes. On arrival outside Settings it restores that
  element when the arrival is the return destination and the element is connected and focusable. Otherwise it calls the
  frame's public `focusContent()`, and it checks the element again after the flush. Matches the data model. The
  exception is the section-switch case (ARCH-001, blocking).
- **Sidebar (FR-009, FR-010, FR-031b, R6):** `settings-navigation.ts` is pure. Section `href`s are `routeHref`
  (`#/settings/<section>`) and the back `href` is `#` + `closeRoute`. The canonical destination is kept separately.
  `SettingsSidebar.svelte` has one `nav` named "Settings" in `sidebar-section`, and two lists labelled by level-2
  headings in `ocelle-section-header`. Items are `ocelle-nav-item` with `aria-current="page"`. A plain activation is
  intercepted and sent to `controller.navigate`/`closeSettings`. A modified click is left to the link. No `studio-`
  event, no window navigation, no I/O (`lint:no-io` passes).
- **Action (FR-008, FR-031a, FR-034):** `SettingsAction.svelte` is an `ocelle-button` in `top-bar-actions` with name
  "Settings" and `aria-pressed` from `actionPressed`. It is mounted only when `actionMounted`, and it calls
  `controller.toggleSettings()` only.
- **Compatibility (FR-012, SC-008):** no contract, host port, wire type or Rust file changed. The frame changes are
  additive (manifest and CHANGELOG updated, `manifest:check` passes).
- **Scope:** every changed file is in the phase's Touches list or is declared in evidence.md (`src/ui/copy.ts`, copy
  only, as in phase 1). `snapshot.ts` was named in T020 but needed no change; evidence.md says so.
- **Tasks:** T015, T051, T016 to T025 are ticked and their work is present (T049 removed by amendment).

## Test quality

- Red commit `e8c63b77` holds only tests and `test/setup/browser.ts`. `red.sh` recorded exit 1. The overlay tests fail
  on their assertions. The model and focus-plan tests fail on the scaffold's `not implemented` throws, which is the
  allowed scaffold form, not a setup error. No test file changed between the red commit and HEAD
  (`git diff e8c63b77..HEAD -- packages/mission-shell/test` is empty). The catalogue test was added in green, as T024
  says.
- Scaffold `b3d0deed` adds dependencies, signatures and empty components only, with no test file.
  `final_tests_on_scaffold_exit` 1.
- No `skip`/`only`/`todo`, no snapshot-only assertion, no conditional assertion in the new files. The `if` in
  `settings-focus-plan.test.ts:61` collects table outcomes, and the assertion that follows it always runs. The two
  `throw`s in the shell tests are guards that fail the test.
- Each acceptance path of the phase has a test: entry, section change, close, Back, the picker and deep-link close
  targets, Escape (logic), and the action's Enter, Space and click. Keyboard paths of the sidebar are in the
  supplementary shell files. The `settings-focus-plan.test.ts:38-47` and `settings-focus-return.test.ts:151` cases for
  "settings-internal navigation moves no focus" encode the behaviour ARCH-001 asks to change.

## Checks run

All on candidate `16a2fa11436d8516c4835dc17917dfa1905f078a` (clean tree). Its source tree equals `e569a846` plus
evidence files. Node v22.24.0, pnpm 11.18.0.

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 2` (the committed `tdd-check.json` named head `8dab5567`, not HEAD) | pass, `problems: []`, head_exit 0, scaffold exit 1, base exit 2 counted only for missing modules |
| `pnpm --filter @moes-media/mission-shell test:logic` | pass, 728 tests |
| `pnpm --filter @moes-media/mission-shell typecheck` | pass, 0 errors, 0 warnings |
| `pnpm lint` | pass |
| `pnpm lint:no-io` | pass |
| `pnpm lint:data-driven` | pass |
| `pnpm lint:styles` | pass |
| `pnpm manifest:check` | pass (manifest gate ok, `elements.d.ts` current) |
| `pnpm test:scripts` | pass, 1591 tests, 0 fail |
| `npm run hygiene` | pass, 0 findings |
| quickstart: `pnpm --filter @moes-media/mission-shell exec vitest run --project unit test/shell/settings-{focus-return,action,sidebar}.test.ts` | **not run**: fails before loading any test, `Missing "./internal/init-operations" specifier in "svelte" package` (the root svelte 5.60.2 compiler against mission-shell's 5.57.1 pin), as evidence.md reports |
| the same three files with a local-only, uncommitted Vitest config (`root` at the repository, `resolve.dedupe: ['svelte']`, Playwright `executablePath` set to the installed headless shell) | pass, 3 files, 39 tests. Supplementary evidence only; the `unit` gate is dormant |
| frame tests §§ A to C, mounted-shell items 12 to 19 of `handoff-14.md`, Storybook and visual | **not run**: `sk-mission-shell` imports the absent `@spec-kitty/elements`, and the `unit-tests`, `storybook-build` and `visual` gates are dormant. The operator accepted this in writing (plan Complexity Tracking, option b) |

## Earlier findings

Round 1: no earlier round for this phase.
