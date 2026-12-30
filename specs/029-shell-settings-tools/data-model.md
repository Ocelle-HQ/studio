# Data model: Settings navigation and the External tools screen

All 030 types (`CapabilitySet`, `ToolInventory`, `ToolObservation`, `PreferencesSnapshot`, `PatchDetail`,
`TestToolRequest`, `BrowseRequest`, `RequestEnvelope`, `SettingsResult<T>`, failure codes, intent details) are used as
030 defines them at `0fc34d08` and are not repeated here. Everything below is transient shell or element state: nothing
is persisted (#75) and nothing crosses the host boundary except through 030's entry points.

## Destination (extends `core/routes.ts`)

```ts
type SettingsSection = 'general' | 'appearance' | 'tools' | 'diagnostics' | 'project' | 'dashboard-layout';
type Destination = /* the seven existing members */
  | { readonly screen: 'settings'; readonly section: SettingsSection; readonly tool?: string };
// LAYOUT.settings = 'settings'  (Layout gains 'settings')
```

- `tool` is allowed only for `tools` and `diagnostics`, and only when `SettingsPort.isKnownTool(tool)`.
- `isValidDestination` accepts a settings destination when the section is known and the tool rule holds.
- Grammar and canonical forms: `contracts/settings-routes.md`.

## SettingsPort (controller ↔ settings session; `src/controller/settings-port.ts`, types only)

| Member | Meaning |
|---|---|
| `isKnownTool(id): boolean` | id is one of 030's four tool ids |
| `offer(state): SectionOffer \| 'pending'` | sections offered for `{ projectOpen, inDevelopment }`; `'pending'` until the first capability resolution settles |
| `onOfferChange(listener): () => void` | the offer became resolved (once) |
| `enterTools(projectKey)` / `leaveTools()` / `projectChanged(projectKey)` | visit boundaries for External tools (FR-035) |
| `intent(name, detail)` | an External tools intent from the screen (the shell's intent table forwards it) |
| `toolsView(): ExternalToolsView` | the screen's current data (for the snapshot) |
| `subscribe(listener)` | session state changed (the controller re-emits its snapshot) |

`SectionOffer` = ordered list of offered `SettingsSection`s in sidebar order (General, Appearance, External tools,
Diagnostics, Project settings, Dashboard layout). The settings landing section is its first element; empty means "no
section" (FR-002, FR-008).

## Section-to-capability table (`src/settings/sections.ts`)

| Section | Needs (capabilities) | Needs (state) | In development? |
|---|---|---|---|
| General | `settings.read` | — | yes |
| Appearance | `settings.read` | — | yes |
| External tools | `tools.observe` | — | no |
| Diagnostics | `diagnostics.read` | — | yes |
| Project settings | `settings.read` | open project | yes |
| Dashboard layout | `settings.read` | open project | yes |

An in-development section is offered only with `ShellOptions.settings.inDevelopment === true` (default `false`, FR-011).

## Controller settings state (in `ShellSnapshot.settings`)

| Field | Type | Rule |
|---|---|---|
| `actionMounted` | boolean | offer resolved and non-empty (FR-008) |
| `actionPressed` | boolean | destination is `settings` (FR-031a) |
| `offer` | `SectionOffer \| 'pending'` | from the port |
| `pendingRoute` | string \| null | a settings route waiting for FR-033 |
| `returnPoint` | `{ destination: Destination; token: number } \| null` | set on arriving in Settings from outside; cleared on arriving outside (FR-032) |
| `closeLabel` | `'missions' \| 'projects'` | `projects` when close goes to the picker (FR-031b) |
| `tools` | `ExternalToolsView \| null` | when the destination is `settings/tools` |

Transitions:

- **Enter** (any arrival in `settings` from a non-settings destination): `returnPoint = { destination: previous,
  token: ++n }`; notification per the existing rules (push for `navigate`, none for a canonical host route).
- **Close** (Settings action while pressed, sidebar back item): navigate (push) to `returnPoint.destination`, or to the
  default destination when there is none.
- **Arrive outside** (close, Back, host route, intent): `returnPoint = null`; the view restores focus when the arrived
  destination deep-equals the cleared return destination, else focuses content (FR-032).
- **Offer change** (project opens or closes, offer resolves): recompute; if the current section is no longer offered,
  replace to the landing section, or to the default destination when the offer is empty (FR-002, FR-008).

## Focus return (view; `src/ui/focus-return.ts`)

`{ token: number; target: Element | null }`. Recorded in the synchronous snapshot subscriber when
`returnPoint.token` changes (deep active element across shadow roots). Used once after `tick()` on arrival at the return
destination; dropped when the token clears.

## ExternalToolsView (session → controller snapshot → screen properties)

| Field | Type | Source |
|---|---|---|
| `status` | `'loading' \| 'error' \| 'empty' \| 'ready'` | FR-035 view state |
| `inventory` | `ToolInventory \| null` | newest issued accepted inventory (read or rescan, FR-036) |
| `saved` | `Record<ToolId, string \| null> \| 'unknown'` | accepted snapshot's device scope (`unknown` without one) |
| `capabilities` | `CapabilitySet` | resolved once per mount |
| `notice` | `FailureCode \| null` | screen-level read or rescan failure (FR-038) |
| `expandTool` | `ToolId \| null` | route tool, applied on the first accepted inventory and on in-section route changes (FR-041) |
| `expandSeq` | number | increments each time `expandTool` must be (re)applied, so the element applies it once per change |
| `rows` | `Record<ToolId, RowState>` | per tool |
| `rescanPending` | boolean | FR-021 |
| `patchPending` | boolean | FR-040 (session-level, survives the visit) |
| `announcement` | `{ seq: number; text: AnnouncementKey } \| null` | one per completed action (FR-022) |
| `inDevelopment`, `diagnosticsOffered` | boolean | for the Diagnostics link (FR-016) |

### RowState

| Field | Type | Rule |
|---|---|---|
| `pending` | `'test' \| 'browse' \| null` | the row's pending request (project-bound tests drop pending on project change) |
| `pendingCandidate` | `TestCandidate \| null` | for FR-021 repeat detection |
| `test` | `{ candidate: TestCandidate; outcome: { ok: true; observation: ToolObservation } \| { ok: false; code: FailureCode } } \| null` | latest accepted test answer |
| `browsed` | `{ seq: number; location: string } \| null` | latest accepted successful browse (element makes it the draft if unedited, R8) |
| `failure` | `FailureCode \| null` | latest row failure (test, browse, apply, reset) |
| `resetToAutomatic` | number | increments on a successful reset, so the element switches the row to Automatic (FR-018) |

## Element-internal row state (`studio-external-tools-screen`)

| Field | Rule |
|---|---|
| `expanded` | at most one row (FR-017) |
| `mode` | seeded on first expansion in a visit: Custom with empty draft when `saved[tool]` is a string, else Automatic |
| `draft` | text; every edit increments `revision` |
| `revision` | number |
| `testIssuedAt` | `{ candidate, revision }` when Test was emitted |
| `testedOk` | true only when `rows[tool].test` is `ok` with an `available` observation, its candidate equals the current draft, and `revision === testIssuedAt.revision` (FR-018, FR-037) |

Apply is submittable iff `mode === 'custom'`, `draft !== ''`, `testedOk`, `rows[tool].pending === null` and
`!patchPending`.

## Session-internal state (`src/settings/external-tools.ts`)

- `late`: one `LateResults` instance per mount (`createLateResults()`).
- `inventoryIssue`: issue counter; each inventory request (read or rescan) records its order; the shown inventory
  records its order (FR-036).
- `acceptedTest[tool]`: `{ candidate, available: boolean, issueOrder }` for the shell's Apply check (R7).
- `visit`: `{ id, projectKey } | null`; answers whose visit ended are settled but not shown or announced (SPEC-3-05).

## Announcement keys (copy in `src/ui/copy` overrides; wording fixed in the copy table, FR-038)

`test-available`, `test-not-available(status)`, `test-failed(code)`, `apply-done`, `apply-failed(code)`,
`reset-done`, `reset-failed(code)`, `rescan-done`, `rescan-failed(code)`, `browse-failed(code)`.
