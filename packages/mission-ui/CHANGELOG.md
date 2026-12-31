# Changelog

All notable changes to `@moes-media/mission-ui` (private, version `0.0.0`) are recorded here, newest first. Element
changes are recorded in `custom-elements.json` as well.

## Unreleased

### Added

- `sk-mission-shell`: the layout value `settings`, additive (Studio #77, mission 029 FR-012). In layout `settings` the
  frame draws no navigation of its own at any tier (no nav items, no footer item, no rail or drawer rail strip, no
  section navigation landmark), no project or mission head, and renders the `sidebar-section` slot as the sidebar's
  content: in the sidebar at the expanded tier, in the flyout at the collapsed tier and in the drawer at the mobile
  tier, each labelled "Settings sidebar". `ShellLayout` gains `'settings'`. Unknown values still fall back to `project`.
