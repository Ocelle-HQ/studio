# Hand-off to #14: settings frame tests and re-run list from mission 029

This section is written to be pasted as one comment on #14. It is complete on its own; the paths are repository
paths, and "the frame" is today's `sk-mission-shell` (`packages/mission-ui/src/elements/sk-mission-shell/`) or, once
#14 has moved the shell onto `ocelle-app-shell`, the part of the new frame that takes over the same job.

## Why these tests come to #14

Mission 029 (Settings navigation and the External tools screen, #77 and #78) changes the frame in two places:

- **Layout `settings`** (029 task T009): a new, additive value of `ShellLayout` and of the frame's `layout` property.
- **Settings flyout toggle and public `focusContent()`** (029 task T021): a frame-owned toggle in the collapsed-tier
  icon column in layout `settings`, and the frame's existing content-focus routine made public.

Their tests cannot run in 029: every test file that loads `sk-mission-shell` imports the mission-ui root and so
`@spec-kitty/elements`, which is absent, and the `unit-tests` gate is dormant. The story tooling also gives no runner
to `packages/mission-ui/test/*.test.ts`, so writing them in 029 would make its red and TDD checks unusable. The
operator therefore decided (029 analysis C1, exception option c, amended to option b on 2026-12-31) that 029 does not
write them: #14 writes them and runs them. The constitution VIII exception in 029's plan (Complexity Tracking) covers
exactly these two frame changes and ends when #14 has run every test below.

## Frame tests #14 writes and runs

Write them in the frame's test files (today `packages/mission-ui/test/sk-mission-shell.test.ts` and
`packages/mission-ui/test/sk-mission-shell-overlays.test.ts`, or their `ocelle-app-shell` successors). Tiers: expanded
at 1280 CSS pixels, collapsed at 1024 and 800 (the plan names 900), mobile at 680, 390 and 320. Each item is one test
or one parameterized case; every assertion listed must hold.

### A. Layout `settings` (029 T009)

1. **No frame navigation of its own.** With `layout = 'settings'` and a non-empty `navItems`, at each tier: no nav
   item is rendered (no `sk-shell-nav-item`, or the new frame's nav item, in the sidebar, icon column, flyout or
   drawer); no rail; no project head and no mission head.
2. **No empty section landmark.** In layout `settings`, at each tier, the shadow root contains no
   `<nav aria-label="Section navigation">` and no other empty navigation landmark of the frame's.
3. **The `sidebar-section` slot is the sidebar's content at every tier.** With a slotted
   `<nav aria-label="Settings">` in `sidebar-section`:
   - expanded: the slotted element is rendered as the content of the sidebar region;
   - collapsed: it is not shown until the flyout opens, then it is rendered inside the flyout;
   - mobile: it is not shown until the drawer opens, then it is rendered inside the drawer.
   In each case exactly one sidebar region (one complementary landmark or the flyout or drawer) holds it.
4. **Sidebar label.** The sidebar region (expanded), the flyout (collapsed) and the drawer (mobile) each have the
   accessible name "Settings sidebar" in layout `settings` (not "Project sidebar").

### B. Settings flyout toggle (029 T021)

5. **Present only where it belongs.** At the collapsed tier in layout `settings` the icon column holds exactly one
   settings flyout toggle; it is absent at the expanded and mobile tiers and in every other layout.
6. **It is an Ocelle button with the right name.** The toggle is an `ocelle-button` (tag name `OCELLE-BUTTON`),
   `customElements.get('ocelle-button')` is defined after importing only the frame module (the frame registers it),
   and its accessible name is "Settings sections".
7. **`aria-expanded` follows `flyoutOpen`.** On the toggle's inner control (`.control` in the toggle's shadow root):
   `aria-expanded="false"` while the flyout is closed and `"true"` while it is open.
8. **`aria-controls` names the flyout only while it exists.** Asserted on the inner control's `ariaControlsElements`,
   not on the host attribute (which `ocelle-button` does not keep):
   - closed: `null`;
   - open: exactly one element, the flyout container (`[data-flyout]`, id `shell-flyout`);
   - closed again: `null`;
   - the same three steps after a tier change from expanded to collapsed, which creates a new toggle.
9. **Keyboard activation uses the existing event.** Focus the toggle; Enter dispatches the frame's existing
   `sk-toggle-flyout` event with `detail.open === true` (cancelable, bubbles, composed) and opens the flyout; Space
   does the same from closed; no new event type is dispatched.
10. **Focus returns to the toggle.** With the flyout open from the toggle, Escape closes it and focus is on the toggle;
    opening it again and clicking outside closes it and focus is on the toggle; a click on the toggle itself is not
    treated as an outside click.

### C. Public `focusContent()` (029 T021)

11. **`focusContent()` is public and moves focus to the main content region.** Calling `shell.focusContent()` on a
    mounted frame (in layout `settings` and in one other layout) puts focus on the main content region (the frame's
    `main` landmark or its focus target), at each tier, and the call is allowed by the type (no cast).

## Re-run list: 029 checks reported "not run"

029 reported these "not run" with the reason "`sk-mission-shell` imports the absent `@spec-kitty/elements`;
`unit-tests` gate dormant; on #14's re-run list" (or, for stories, "`storybook-build` and `visual` dormant;
`pnpm storybook` cannot start"). #14 runs each one and records the result:

12. **SC-007 layout part.** With the composed Settings sidebar in the mounted shell at 1280, 900 and 390 CSS pixels:
    the expected tier, exactly one sidebar region holding the Settings navigation, and no horizontal scroll
    (`document.documentElement.scrollWidth <= innerWidth`).
13. **Flyout toggle and drawer Escape in the mounted shell** (029 US1 AS5, US6 AS2 and AS3): at the collapsed tier
    the toggle opens the flyout with the Settings sections and Escape closes it with focus on the toggle; at the
    mobile tier the drawer opens with the Settings sections and Escape closes it with focus on the drawer's trigger.
14. **Drawer and flyout close on every settings navigation in the frame**: entering Settings, changing section,
    closing Settings and Back each leave `drawerOpen` and `flyoutOpen` false in the rendered frame.
15. **Focus restore through the mounted shell** (029 US1 AS1 and AS6, SC-002 focus part): entering Settings from the
    Settings action and closing it puts focus back on the Settings action; when that element is gone, focus goes to
    the main content region through `focusContent()`; a settings-internal navigation (a section switch) puts focus on
    the main content region, also when it closes the drawer (mobile tier) or the flyout (collapsed tier).
16. **PropsHost Settings-action case**: the Settings action (an `ocelle-button` with `aria-pressed`) mounted through
    the shell's PropsHost test host, pressed while in Settings and not pressed elsewhere, absent when no section is
    offered.
17. **Mounted-shell External tools flows**: the `studio-external-tools-screen` element rendered by the shell for
    `#/settings/tools`, its five intents reaching the shell's forwarding commands, and the result shown in the
    element (see 029's spec, US3 to US5). Run with it the intent sweep
    `packages/mission-shell/test/shell/intents.test.ts`, amended by 029 (phase 4 review round 1, ARCH-001) to the
    new table: 45 pairs, 28 distinct events, 10 hosting tags and 45 counted entries, with one mounted-shell case per
    `studio-external-tools-screen` pair (the four forwarded intents each send exactly one settings request through
    `settingsIntent`; `studio-open-diagnostics` navigates to `/settings/diagnostics/git` through `openDiagnostics`).
18. **SC-004 in the dashboard stories**: tabbing through the External tools stories of the dashboard (read-only)
    presentation reaches 0 focusable mutating or probing controls.
19. **Story review and visual baselines**: review the `Shell/Settings` (SET-S-20 to SET-S-27) and
    `External tools screen` (SET-S-01 to SET-S-15) stories in light and dark; refresh the 11 `shell-*` baselines in
    `apps/storybook/tests/visual/__snapshots__/` (`shell-layouts--*` ×6, `shell-connection-banners--*` ×5), which
    029's Settings action knowingly changes, and confirm that the 43 `mission-shell--*` baselines are unchanged.

## Notes for #14's migration

- The settings flyout toggle is an `ocelle-button` inside a frame whose other controls are still `sk-button`; #14's
  move to `ocelle-app-shell` removes the mixed state.
- 029's decisions behind items 12 to 15 (overlay closing, focus plan, sidebar model) are covered by CI-gated Node
  tests in `packages/mission-shell/test/logic/` (`settings-overlays`, `settings-focus-plan`,
  `settings-sidebar-model`); #14's tests cover the rendered frame only.
