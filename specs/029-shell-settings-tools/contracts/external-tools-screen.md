# Contract: `studio-external-tools-screen` (mission-ui element)

Data in through properties, intents out as `bubbles: true, composed: true` CustomEvents (constitution I). The element
performs no I/O and adds no event name: every event it dispatches is one of 030's intents with 030's exact detail
(FR-019, FR-030). Recorded in `packages/mission-ui/custom-elements.json` (`pnpm manifest:check`, which accepts the
`studio-` prefix after this mission, research R12); `@screen` element, so it has `status`. Its decisions live in the
pure modules `src/logic/external-tools-row.ts` and `src/logic/external-tools-copy.ts`; its property types in
`src/logic/external-tools-types.ts`, exported from `src/index.ts` (data-model).

## Properties

| Property | Type | Notes |
|---|---|---|
| `status` | `'loading' \| 'error' \| 'empty' \| 'ready'` | reflected; FR-015 |
| `inventory` | `ToolInventory \| null` | rows in known-tool order, only the inventory's rows (FR-014) |
| `saved` | `SavedLocations` | saved custom location per tool, or `'unknown'` |
| `capabilities` | `CapabilitySet` | with `offerAction` decides which controls render (FR-018) |
| `rows` | `Record<ToolId, RowState>` | data-model "RowState" (includes `applied`, `resetToAutomatic`, `browsed`) |
| `rescanPending`, `patchPending` | boolean | FR-021, FR-040 |
| `notice` | `ScreenNotice \| null` | screen-level failure; the error state's text when `status` is `error` (FR-038) |
| `expandTool`, `expandSeq` | `ToolId \| null`, number | FR-041 |
| `diagnosticsLink` | boolean | the Diagnostics section is offered (FR-016) |
| `announcements` | `readonly Announcement[]` | spoken in `seq` order, each `seq` once, through one polite live region |

## Events (030 intents only)

| Control | Event | Detail |
|---|---|---|
| Test connection | `studio-tool-test` | `{ schemaVersion: 1, tool, candidate: { kind: 'automatic' } \| { kind: 'custom', location: <draft as typed> } }` |
| Browse | `studio-tool-browse` | `{ schemaVersion: 1, tool }` |
| Apply | `studio-settings-patch` | `{ schemaVersion: 1, scope: 'device', set: { 'tools.<tool>.customLocation': <draft> } }` |
| Reset to automatic | `studio-settings-patch` | `{ schemaVersion: 1, scope: 'device', reset: ['tools.<tool>.customLocation'] }` |
| Rescan | `studio-tools-rescan` | `{ schemaVersion: 1 }` |
| Diagnostics link | `studio-open-diagnostics` | `{ schemaVersion: 1, tool }` |

- The event names are string literals at the dispatch sites (required by `scripts/check-manifest.mjs`); a Node test
  pins the manifest's events to 030's intent-name constants. The manifest declares no `studio-open-setup-guidance`
  (research R12).
- The details are built by one pure function of the row model, `intentDetail(action, tool, mode, draft)` in
  `src/logic/external-tools-row.ts` (`action` one of `test`, `browse`, `apply`, `reset`, `rescan`,
  `open-diagnostics`), from 030's `constants.ts` (schema version, scope `device`, the
  `tools.<tool>.customLocation` field path, the candidate kinds). The element only dispatches what it returns, so
  every exact payload above is asserted in the CI-gated Node row-model test (FR-028), not only in the browser tests.
- Every `ocelle-*` event is stopped at the render root; only the intents above leave the element.

## Rendering and interaction rules

- A control renders only when `offerAction(observation, capabilities, action)` allows it (Rescan: `tools.scan`).
  The setup guidance action never renders in this mission (FR-016).
- A control whose own request is pending carries `busy` (it keeps focus and reports `aria-busy`): Test, Browse, Apply
  and Reset while a device patch is pending, Rescan. A control behind a gate (empty or untested draft) carries
  `disabled` (exposed as unavailable).
- Focus after results: a successful Apply moves focus to the draft field; a successful Reset to the mode choice
  (Automatic); a cancelled browse keeps it on Browse; otherwise focus stays where it is.
- Expanding or collapsing emits nothing and keeps focus on the row header (FR-017). `ocelle-disclosure-toggle` (find
  in page, `click()`) sets the expanded row and closes the others; the event is stopped.
- The draft follows the native `input` event and `ocelle-form-input-change`; Test and Apply read the field's current
  value. Each edit increments the revision (data-model).
- With `capabilities` lacking `tools.edit-path`, no path is rendered (FR-014).
- The polite live region is the only announcing channel: `ocelle-notice` is rendered without `announce`, failures are
  not set as `ocelle-form-input`'s `error`, and the region is cleared before each new text.
- Failure presentation per FR-038 and § Copy: row failures on the row (`RowState.failure`, or `RowState.test` with a
  failure or a non-`available` observation), screen failures as a notice, the inventory read failure with no
  inventory as the `error` state.

## Copy (FR-038; owner `src/logic/external-tools-copy.ts`)

A failure text is the request kind's lead followed by the code's sentence.

| Request kind | Lead |
|---|---|
| inventory read | "Could not read the tools:" |
| snapshot read | "Could not read the saved locations:" |
| rescan | "Rescan failed:" |
| test | "Test connection failed:" |
| browse | "Browse failed:" |
| apply | "Apply failed:" |
| reset | "Reset to automatic failed:" |

| Code | Sentence | Kinds |
|---|---|---|
| `not-permitted` | "the host refused this request." | all |
| `not-available` | "this host does not support this request." | all |
| `host-failed` | "the host could not complete the request." | all |
| `malformed-answer` | "the host's answer could not be used." | all |
| `invalid-value` (test) | "the location is not an absolute location." | test (shell decode, no host request) |
| `invalid-value` (apply) | "the location is not accepted as an absolute location." | apply |
| other patch validation codes | "the change was rejected as invalid." | apply, reset |
| `cancelled` | nothing shown, nothing announced | browse |
| `stale`, `capability-missing` | never shown | — |

| Announcement key | Text |
|---|---|
| `test-available` | "Test connection: available." |
| `test-not-available` | "Test connection: <status label>." (label of the announcement's `observation`) |
| `test-automatic` | "Automatic resolution: <status label>." (label of the announcement's `observation`) |
| `test-failed`, `apply-failed`, `reset-failed`, `rescan-failed`, `browse-failed` | the failure text above |
| `apply-done` | "Custom location applied." |
| `reset-done` | "Reset to automatic resolution." |
| `rescan-done` | "Rescan complete." |

Status labels (`ocelle-pill-tag` text and the `<status label>` above) are keyed by availability, requirement and the
`permission-denied` reason of the observation (spec FR-015, US3 AS2), also in `external-tools-copy.ts`. The status key
is chosen by the first matching row:

| Status key | When (030 observation) | Label |
|---|---|---|
| `permission-denied` | reason `permission-denied` | "Permission denied" |
| `incompatible` | availability `incompatible` | "Incompatible" |
| `unavailable-required` | availability `unavailable`, requirement `required` | "Unavailable (required)" |
| `unavailable-optional` | availability `unavailable`, requirement `optional` | "Unavailable (optional)" |
| `pending` | availability `pending` | "Checking" |
| `untested` | availability `untested` | "Not tested" |
| `available` | availability `available` | "Available" |

Viewing impact (spec FR-014, FR-016, US3 AS1-AS2): each row's impact text is taken from 030's `viewingImpact`
(never computed by the screen). For `none` and `unknown` it is the impact sentence alone; for `reduced` and `blocked`
it is the impact lead followed by the cause of the row's status key, so a missing required service, an incompatible
CLI and a missing optional CLI each read differently.

| Impact (030) | Sentence or lead |
|---|---|
| `none` | "Viewing not affected." |
| `unknown` | "Effect on viewing not known until the tool is checked." |
| `reduced` | "Viewing works with less information:" |
| `blocked` | "Viewing is blocked:" |

| Status key | Cause |
|---|---|
| `permission-denied` | "running this tool is not permitted." |
| `incompatible` | "this version is not compatible." |
| `unavailable-required` | "a required tool is unavailable." |
| `unavailable-optional` | "an optional tool is unavailable." |

Files-only sentence (FR-016): a row of the Spec Kit CLI (030's `specify` tool constant, not a literal) whose impact is
`reduced` or `blocked` also shows "Missions are read from files only." after its impact text.

### Presentation (FR-014, FR-015, FR-018, FR-035)

The non-failure texts, also in `external-tools-copy.ts`. With an inventory shown (view state `ready` or `empty`), the
screen heads the rows with the scan-state label, the last completed scan and the totals.

| Scan state (030 `scan`) | Label |
|---|---|
| `never` | "Never scanned" |
| `running` | "Scanning" |
| `partial` | "Partial scan" |
| `complete` | "Scan complete" |

| Text | Wording |
|---|---|
| Last completed scan | "Last completed scan: <lastCompletedScanAt>." (the inventory's value as given); without it: "No completed scan yet." |
| Totals (030 `inventoryTotals`) | "<available> available", "<attention> need attention", "<untested> not tested" |
| Scope statement (expanded row, Custom mode, before Apply) | "Applies to this device only." |
| Saved location | a string: "Saved location: <location>"; `null`: "Saved location: none."; `'unknown'`: "Saved location: unknown." |
| Loading (view state `loading`) | "Loading the tools." |
| Empty state (view state `empty`) | "No tools found yet. A scan has not run." |

The loading text is no scan-state label; the read-failed state shows the failure text of § Copy, not a scan state
(FR-015).

## Stories (FR-027; `studio-external-tools-screen.stories.ts`, title `External tools screen`)

Element-local synthetic data from `fixtures.ts` in the element folder (excluded from the manifest; mission-ui does not
import mission-shell). Every story renders inside `shellFrame` with layout `settings`; each is tagged with its id
(catalogue test, research R14). Light stories set `data-theme="light"` with a story-level decorator after the global
dark one.

| Id | Story | Seeded by | Width tag |
|---|---|---|---|
| SET-S-01 | Available (SET-03), `ready`, four rows | healthy inventory | `vw-1280` |
| SET-S-02 | Needs attention (SET-04) with the Diagnostics link | degraded inventory, `diagnosticsLink` | `vw-1280` |
| SET-S-03 | Needs attention, live default (no Diagnostics link) | degraded inventory | `vw-1280` |
| SET-S-04 | Loading | `status: 'loading'` | — |
| SET-S-05 | Read failed | `status: 'error'`, `notice` | — |
| SET-S-06 | Never scanned | `status: 'empty'` | — |
| SET-S-07 | Three rows (partial scan) | partial inventory | — |
| SET-S-08 | All rows collapsed | `expandTool: null` | — |
| SET-S-09 | Untested draft (Apply not submittable) | `saved[tool]` a string, `rows[tool].browsed`, `expandTool` | — |
| SET-S-10 | Testing | `rows[tool].pending: 'test'`, `expandTool` | — |
| SET-S-11 | Saved custom location | `saved[tool]` a string, `expandTool` | — |
| SET-S-12 | Read-only (dashboard, no paths) | dashboard capabilities and inventory | — |
| SET-S-13 | Mobile with long values | long location, version and project name | `vw-390` |
| SET-S-14 | Available, light theme | as SET-S-01 | `vw-1280` |
| SET-S-15 | Needs attention, light theme | as SET-S-02 | `vw-1280` |

The tested state (Apply submittable) follows only the element's own Test of a typed draft; it is covered by the
element's interaction tests and by the row model's Node tests, not by a story (spec FR-027 as amended).
