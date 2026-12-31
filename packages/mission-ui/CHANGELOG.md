# Changelog

All notable changes to `@moes-media/mission-ui` (private, version `0.0.0`) are recorded here, newest first. Element
changes are recorded in `custom-elements.json` as well.

## Unreleased

### Added

- `studio-external-tools-screen`: the External tools screen of Settings, a new element (Studio #77, mission 029
  FR-013 to FR-019, FR-022, FR-023, FR-025, FR-037, FR-038, FR-041). One expandable row per tool of the 030 inventory
  (status as text and colour, role, version, source, location where the host shows paths, effect on viewing), the
  scan summary and totals, Rescan, and per row the custom path editing the capabilities offer (Automatic or Custom,
  Browse, Test connection, Apply only after a successful Test of the typed path, Reset to automatic) and the
  Diagnostics link. Data in through 12 properties (`status`, `inventory`, `saved`, `capabilities`, `rows`,
  `rescanPending`, `patchPending`, `notice`, `expandTool`, `expandSeq`, `diagnosticsLink`, `announcements`); out
  through the 030 intents `studio-tool-test`, `studio-tool-browse`, `studio-settings-patch`, `studio-tools-rescan`
  and `studio-open-diagnostics` (bubbling, composed), the first events of the `studio-` prefix. Built on Ocelle
  elements; every `ocelle-*` event is stopped at its render root. One polite live region. Exported with its status
  type, its intent detail types and the property types; its decisions are the pure modules
  `logic/external-tools-row.ts` and `logic/external-tools-copy.ts`.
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
