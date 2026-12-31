# Changelog

All notable changes to `@moes-media/mission-ui` (private, version `0.0.0`) are recorded here, newest first. Element
changes are recorded in `custom-elements.json` as well.

## Unreleased

### Added

- `sk-mission-shell`: the settings flyout toggle and a public `focusContent()` (Studio #77, mission 029 FR-005, FR-009,
  FR-012). In layout `settings` at the collapsed tier the icon column holds one `ocelle-button` named "Settings
  sections" (the frame now registers `@ocelle/elements/ocelle-button.js`); its `aria-expanded` follows `flyoutOpen`,
  Enter and Space dispatch the existing `sk-toggle-flyout` event, and after each render it names the flyout container
  (`[data-flyout]`, now with the id `shell-flyout`) in `aria-controls` while the flyout is open and clears it while it
  is closed. Escape and an outside close return focus to it. The toggle's own `ocelle-button-activate` event is stopped
  at the toggle: no new event crosses the frame. `focusContent()`, private until now, is public: it moves focus to the
  main content region. The frame's other controls are still `sk-button` (until Studio #14).
- `sk-mission-shell`: the layout value `settings`, additive (Studio #77, mission 029 FR-012). In layout `settings` the
  frame draws no navigation of its own at any tier (no nav items, no footer item, no rail or drawer rail strip, no
  section navigation landmark), no project or mission head, and renders the `sidebar-section` slot as the sidebar's
  content: in the sidebar at the expanded tier, in the flyout at the collapsed tier and in the drawer at the mobile
  tier, each labelled "Settings sidebar". `ShellLayout` gains `'settings'`. Unknown values still fall back to `project`.
