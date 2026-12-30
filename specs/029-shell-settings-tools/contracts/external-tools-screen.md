# Contract: `studio-external-tools-screen` (mission-ui element)

Data in through properties, intents out as `bubbles: true, composed: true` CustomEvents (constitution I). The element
performs no I/O and adds no event name: every event it dispatches is one of 030's intents with 030's exact detail
(FR-019, FR-030). Recorded in `packages/mission-ui/custom-elements.json` (`pnpm manifest:check`); `@screen` element, so
it has `status`.

## Properties

| Property | Type | Notes |
|---|---|---|
| `status` | `'loading' \| 'error' \| 'empty' \| 'ready'` | reflected; FR-015 |
| `inventory` | `ToolInventory \| null` | rows in known-tool order, only the inventory's rows (FR-014) |
| `saved` | `Record<ToolId, string \| null> \| 'unknown'` | saved custom location per tool |
| `capabilities` | `CapabilitySet` | with `offerAction` decides which controls render (FR-018) |
| `rows` | `Record<ToolId, RowState>` | data-model "RowState" |
| `rescanPending`, `patchPending` | boolean | FR-021, FR-040 |
| `notice` | `FailureCode \| null` | screen-level failure (FR-038) |
| `expandTool`, `expandSeq` | `ToolId \| null`, number | FR-041 |
| `diagnosticsLink` | boolean | the Diagnostics section is offered (FR-016) |
| `announcement` | `{ seq, text } \| null` | spoken once per `seq` through a polite live region |

## Events (030 intents only)

| Control | Event | Detail |
|---|---|---|
| Test connection | `studio-tool-test` | `{ schemaVersion: 1, tool, candidate: { kind: 'automatic' } \| { kind: 'custom', location: <draft as typed> } }` |
| Browse | `studio-tool-browse` | `{ schemaVersion: 1, tool }` |
| Apply | `studio-settings-patch` | `{ schemaVersion: 1, scope: 'device', set: { 'tools.<tool>.customLocation': <draft> } }` |
| Reset to automatic | `studio-settings-patch` | `{ schemaVersion: 1, scope: 'device', reset: ['tools.<tool>.customLocation'] }` |
| Rescan | `studio-tools-rescan` | `{ schemaVersion: 1 }` |
| Diagnostics link | `studio-open-diagnostics` | `{ schemaVersion: 1, tool }` |

Field paths and literal values come from 030's `constants.ts`; the element spells none (`lint:data-driven`).

## Rendering rules

- A control renders only when `offerAction(observation, capabilities, action)` allows it (Rescan: `tools.scan`).
  The setup guidance action never renders in this mission (FR-016).
- Rendered but not submittable controls carry `disabled` (exposed as unavailable).
- Expanding/collapsing emits nothing and keeps focus on the row header (FR-017).
- With `capabilities` lacking `tools.edit-path`, no path is rendered (FR-014).
- Failure presentation per FR-038, with text from the element's copy table.

## Stories (FR-027)

`studio-external-tools-screen.stories.ts`: available (SET-03), needs attention (SET-04) with and without the
Diagnostics link, `loading`, `error`, `empty`, `ready`, three rows, collapsed, untested draft, testing, tested, saved,
read-only (dashboard), mobile with long values; light and dark through the Storybook theme toolbar. Synthetic data from
030's fixtures (story files may import the testing entry).
