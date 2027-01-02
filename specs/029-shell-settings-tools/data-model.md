# Data model: Settings navigation and the External tools screen

All 030 types (`CapabilitySet`, `ToolInventory`, `ToolObservation`, `PreferencesSnapshot`, `PatchDetail`,
`TestToolRequest`, `BrowseRequest`, `RequestEnvelope`, `SettingsResult<T>`, failure codes, intent details) are used as
030 defines them at `0fc34d08` and are not repeated here. Everything below is transient shell or element state: nothing
is persisted (#75) and nothing crosses the host boundary except through 030's entry points.

**Where types live**: route and controller types in mission-shell (`core/`, `controller/`). The External tools view
types (`ExternalToolsView`, `RowState`, `TestCandidate`, `TestOutcome`, `RowFailure`, `ScreenNotice`, `Announcement`,
`AnnouncementKey`, `SavedLocations`) are declared in `packages/mission-ui/src/logic/external-tools-types.ts`, exported
from `packages/mission-ui/src/index.ts` (phase 4), and imported with `import type` from the deep path
`@moes-media/mission-ui/src/logic/external-tools-types` (in every phase, never from the root) by `src/settings/**`,
`src/controller/settings-port.ts` and `src/controller/snapshot.ts` (mission-ui cannot import mission-shell, and
`scripts/typings.mjs` needs every element property type exported by mission-ui). Runtime imports of 030's vocabulary in
Node code (`src/settings/**`, `src/testing.ts`, `src/client/settings-controllable.ts`, `test/logic/**`) use the deep
path `@moes-media/mission-ui/src/contract/settings/index` (research R1). `src/controller/**` and `src/ui/**` never use
that path: they take 030's vocabulary types (for example `IntentName`, the type of `SettingsPort.intent`'s `name`)
only with `import type` from the mission-ui root `@moes-media/mission-ui`, which re-exports the vocabulary and is erased
at compile time. No file under `src/controller/**`, `src/ui/**` or `src/Shell.svelte`, comments included, contains a
text that 030's `test/logic/settings-surface.test.ts` scans for (`contract/settings`, `host-settings`, `late-results`,
`settings-fixture`, the seven `safe*` entry-point names, `createLateResults`); the guard matches by text and stays
unamended (research R2).

## Destination (extends `core/routes.ts`)

```ts
type SettingsSection = 'general' | 'appearance' | 'tools' | 'diagnostics' | 'project' | 'dashboard-layout';
type Destination = /* the seven existing members */
  | { readonly screen: 'settings'; readonly section: SettingsSection; readonly tool?: string };
// LAYOUT.settings = 'settings'  (Layout gains 'settings'; mission-ui ShellLayout gains 'settings')

interface NormalisedRoute {
  destination: Destination;
  canonical: boolean;
  /** Settings routes only: 'landing' → the controller resolves the landing section; 'section' → the parsed section,
   *  tool dropped because its segment failed the syntax. Absent for canonical and non-settings routes. */
  settings?: 'landing' | 'section';
}
```

- `tool` is allowed only for `tools` and `diagnostics`; core checks its syntax (`^[a-z][a-z0-9-]{0,63}$`), the
  controller checks membership through `SettingsPort.isKnownTool`.
- `isValidDestination` accepts a settings destination when the section is known and the tool rule (section and
  syntax) holds.
- `parseRoute` returns the provisional `{ settings, general }` for a `'landing'` route (research R3).
- Grammar and canonical forms: `contracts/settings-routes.md`.

## Controller options and project state

| Option | Public? | Meaning |
|---|---|---|
| `settings?: { inDevelopment?: boolean }` | yes (`ShellOptions`) | offer in-development sections (FR-011) |
| `projectId?: string` | yes (`ShellOptions`) | the open project's identity for 030's binding (research R4) |
| `settingsPort?: SettingsPort` | no (controller-only, like `afterRender`) | the settings session; `MissionShell.svelte` passes it |

`setClient(client, route?, projectId?)` replaces client and identity together. **Project open** = `client !== null`.
**Binding** = `projectId` when a project is open and an identity was given, else none. The project state is never
unknown in the controller.

## SettingsPort (controller ↔ settings session; `src/controller/settings-port.ts`, types only)

| Member | Meaning |
|---|---|
| `isKnownTool(id): boolean` | id is one of 030's four tool ids |
| `offer(state): SectionOffer \| 'pending'` | sections offered for `{ projectOpen, inDevelopment }`; `'pending'` until the first capability resolution settles |
| `onOfferChange(listener): () => void` | the offer became resolved (once) |
| `enterTools(binding)` / `leaveTools()` / `projectChanged(binding)` | visit boundaries for External tools (FR-035); `binding: string \| null` |
| `toolsRoute(tool)` | the route's tool (`string \| null`) on entry and on each route change within External tools; sets `ExternalToolsView.expandTool` (FR-041) |
| `intent(name, detail)` | an External tools intent from the screen, forwarded by the intent table; `name` is one of the four External tools intents (030's `IntentName`, imported with `import type` from the mission-ui root, never the deep contract path; "Where types live"), `detail` is undecoded |
| `decodeDiagnostics(detail): { tool?: string } \| null` | decodes a `studio-open-diagnostics` detail with 030's decoder (null when it does not decode, an unknown tool included) |
| `toolsView(): ExternalToolsView` | the screen's current data (for the snapshot) |
| `subscribe(listener)` | session state changed (the controller re-emits its snapshot) |
| `destroy()` | release (called by `MissionShell.svelte` on destroy) |

The External tools members (`enterTools`, `leaveTools`, `projectChanged`, `toolsRoute`, `intent`,
`decodeDiagnostics`, `toolsView`) are optional in the TypeScript interface: a port without the section (the phase 1
and 2 fake ports) still satisfies it, and the controller calls each member only when present. The real session
(`createSettingsSession`) implements every member.

`SectionOffer` = ordered list of offered `SettingsSection`s in sidebar order (General, Appearance, External tools,
Diagnostics, Project settings, Dashboard layout). The settings landing section is its first element; empty means "no
section" (FR-002, FR-008).

## Intent commands (`IntentCommands` in `controller/shell-controller.ts`)

| Command | Called by | Does |
|---|---|---|
| `settingsIntent(name, detail)` | table entries `studio-tool-test`, `studio-tool-browse`, `studio-settings-patch`, `studio-tools-rescan` on `studio-external-tools-screen` | forwards to `SettingsPort.intent(name, detail)`; nothing without a port |
| `openDiagnostics(detail)` | table entry `studio-open-diagnostics` | decodes through `SettingsPort.decodeDiagnostics`; on success and with Diagnostics offered, pushes `{ settings, diagnostics, tool? }` and closes the drawer and flyout; otherwise nothing (FR-039) |

`HostingTag` gains `'studio-external-tools-screen'`. No entry for `studio-open-setup-guidance` (research R12).

## Section-to-capability table (`src/settings/sections.ts`)

| Section | Needs (capabilities) | Needs (state) | In development? |
|---|---|---|---|
| General | `settings.read` | — | yes |
| Appearance | `settings.read` | — | yes |
| External tools | `tools.observe` | — | no |
| Diagnostics | `diagnostics.read` | — | yes |
| Project settings | `settings.read` | project open | yes |
| Dashboard layout | `settings.read` | project open | yes |

An in-development section is offered only with `ShellOptions.settings.inDevelopment === true` (default `false`, FR-011).

## Controller settings state (in `ShellSnapshot.settings`)

| Field | Type | Rule |
|---|---|---|
| `actionMounted` | boolean | offer resolved and non-empty (FR-008) |
| `actionPressed` | boolean | destination is `settings` (FR-031a) |
| `offer` | `SectionOffer \| 'pending'` | from the port |
| `pendingRoute` | string \| null | a settings route waiting for the capability resolution (FR-033) |
| `returnPoint` | `{ destination: Destination; token: number } \| null` | set on arriving in Settings from outside; cleared on arriving outside (FR-032) |
| `closeLabel` | `'missions' \| 'projects'` | `projects` when close goes to the picker (FR-031b) |
| `closeRoute` | string | canonical route of the close target (what close navigates to and `routeChanged` reports); the back item's `href` is `routeHref` of the close target, `#` followed by this route |
| `projectName` | string \| null | the open project's name from the existing project chrome read, for the project group heading |
| `tools` | `ExternalToolsView \| null` | when the destination is `settings/tools` |

Sidebar item links (`src/ui/settings-navigation.ts`, research R6): every section item's and the back item's `href` is
`routeHref(destination)` (`#/settings/<section>`, `#/missions`, `#/projects`), as for every existing shell nav item;
activation is intercepted and navigates to the canonical destination, so a modified or middle click stays in the
shell's `#` route space.

Transitions:

- **Resolve** a settings route: syntax (core) → wait while the offer is `'pending'` → membership (`isKnownTool`) →
  offer (landing section, or the default destination when the offer is empty) → notify. Settings destinations are
  exempt from the desktop null-client coercion to `projects` (research R4).
- **Enter** (any arrival in `settings` from a non-settings destination): `returnPoint = { destination: previous,
  token: ++n }`; notification per the existing rules (push for `navigate`, none for a canonical host route).
- **Settings navigation** (section item, back item, `openDiagnostics`): `drawerOpen = false`, `flyoutOpen = false`.
- **Close** (Settings action while pressed, sidebar back item): navigate (push) to `returnPoint.destination`, or to the
  default destination when there is none (`/projects` for a null client on the desktop).
- **Arrive outside** (close, Back, host route, intent): `returnPoint = null`; the view restores focus when the arrived
  destination deep-equals the cleared return destination, else focuses the main content region (FR-032).
- **Offer change** (`setClient`, offer resolves): recompute; if the current section is no longer offered, replace to
  the landing section, or to the default destination when the offer is empty (FR-002, FR-008).
- **Client change while External tools is shown**: `SettingsPort.projectChanged(binding)`.

## Focus return (view; `src/ui/focus-return.ts`)

`{ token: number; target: Element | null }`. Recorded in the synchronous snapshot subscriber when
`returnPoint.token` changes (deep active element across shadow roots; for entry by the Settings action, the action).
Used once on arrival at the return destination, after `tick()` and the frame's `updateComplete` (so after the frame's
own overlay focus); kept across a section switch; dropped when the token clears. Pure decision:
`focusPlan({ withinSettings?, arrivedIsReturn, recorded: { connected, focusable } | null })` → `'recorded' |
'content'`; `withinSettings` (a section switch, research R5) answers `'content'`; `'content'` calls the frame's public
`focusContent()`.

## ExternalToolsView (session → controller snapshot → screen properties)

| Field | Type | Source |
|---|---|---|
| `status` | `'loading' \| 'error' \| 'empty' \| 'ready'` | FR-035 view state |
| `inventory` | `ToolInventory \| null` | newest issued accepted inventory (read or rescan, FR-036) |
| `saved` | `SavedLocations` = `Record<ToolId, string \| null> \| 'unknown'` | accepted snapshot's device scope (`unknown` without one) |
| `capabilities` | `CapabilitySet` | resolved once per mount |
| `notice` | `ScreenNotice \| null` = `{ kind: 'read-inventory' \| 'read-snapshot' \| 'rescan'; code: FailureCode }` | screen-level failure (FR-038); with `status: 'error'` it is the error state's text |
| `expandTool` | `ToolId \| null` | route tool, applied on the first accepted inventory and on in-section route changes (FR-041) |
| `expandSeq` | number | increments each time `expandTool` must be (re)applied; reset to 0 on `enterTools` and then set for the entry |
| `rows` | `Record<ToolId, RowState>` | per tool |
| `rescanPending` | boolean | FR-021 |
| `patchPending` | boolean | FR-040 (session-level, survives the visit) |
| `announcements` | `readonly Announcement[]` | the visit's announcements, oldest first, at most 16 (oldest dropped); emptied on `enterTools` |
| `diagnosticsLink` | boolean | the Diagnostics section is offered (FR-016) |

`Announcement` = `{ seq: number; key: AnnouncementKey; tool?: ToolId; code?: FailureCode; observation?: ToolObservation }`
(the test answer's observation, from which the element derives the status label; the shell passes no label). `seq`
increases across the mount; the element speaks every announcement with a `seq` greater than the last it spoke, in
order (a fresh element starts at 0, and the list is empty at entry).

### RowState

| Field | Type | Rule |
|---|---|---|
| `pending` | `'test' \| 'browse' \| null` | the row's own pending request |
| `pendingCandidate` | `TestCandidate \| null` | for FR-021 repeat detection |
| `test` | `{ candidate: TestCandidate; outcome: TestOutcome } \| null`, `TestOutcome` = `{ ok: true; observation: ToolObservation } \| { ok: false; code: FailureCode }` | latest accepted test answer, or the decode refusal `invalid-value` for a relative candidate (FR-020) |
| `browsed` | `{ seq: number; location: string } \| null` | latest accepted successful browse; the element applies it (research R8) |
| `failure` | `RowFailure \| null` = `{ kind: 'test' \| 'browse' \| 'apply' \| 'reset'; code: FailureCode }` | latest row failure to show |
| `applied` | number | increments on an accepted successful device patch that set this tool; the element clears the draft and stays in Custom |
| `resetToAutomatic` | number | increments on an accepted successful reset of this tool; the element switches the row to Automatic |

Initial value (and value after `enterTools`): all `null`, counters 0.

## Session transitions (`src/settings/external-tools.ts`)

- **enterTools(binding)**: start a visit `{ id: ++visit, binding }`; reset `announcements`, every `RowState`, `notice`,
  `expandSeq`; `status = 'loading'`; issue the inventory read and (with `settings.read`) the snapshot read under
  `binding`. `patchPending` is kept (SPEC-3-05).
- **leaveTools()**: end the visit; answers of its requests are still accepted by the helper (which settles them) but
  change nothing shown and add no announcement, except that a settled device patch clears `patchPending`.
- **projectChanged(binding)**: the visit's binding becomes `binding`; for every tool `RowState.test = null`,
  `acceptedTest[tool] = null`, `pending: 'test'` → `null` with `pendingCandidate = null`; `rescanPending = false`;
  re-issue the inventory and snapshot reads under the new binding (the shown values stay until their answers are
  accepted). Pending browse and `patchPending` continue (project-independent).
- **intent(name, detail)**: decode first (`decodeIntentPayload`); a relative test candidate → `RowState.test =
  { candidate, outcome: { ok: false, code: 'invalid-value' } }` with an announcement, no request; any other decode
  failure → nothing. Then the capability and `offerAction` check (refusal shows nothing), then the repeat and pending
  checks (FR-021, FR-040), the shell Apply check (FR-018), then the entry point.
- **toolsRoute(tool)**: `expandTool` = the tool when it is a known tool id, else `null`; `expandSeq` is bumped only
  once an inventory of the visit has been accepted (before that, the first accepted inventory applies it) (FR-041).
- **Shell Apply check (FR-018)**: an apply patch is sent only when `acceptedTest[tool]` is custom, `available`, of
  the exact location, and its `issueOrder` is the newest issued for the tool. Two consequences of FR-018 and FR-023:
  a relative candidate refused by the decode counts as a newer, failed test of the tool (it takes an issue order, so
  an earlier accepted test no longer allows Apply), and a successful apply deletes `acceptedTest[tool]` (the draft is
  cleared, so applying the same location again needs a new successful test). A failed apply keeps it.

## Session-internal state

- `late`: one `LateResults` instance per mount (`createLateResults()`).
- `inventoryIssue`: issue counter; each inventory request (read or rescan) records its order; the shown inventory
  records its order (FR-036).
- `acceptedTest[tool]`: `{ candidate, available: boolean, issueOrder }` for the shell's Apply check (FR-018).
- `visit`: `{ id, binding } | null`.

## Element-internal row state (`studio-external-tools-screen`, rules in `src/logic/external-tools-row.ts`)

| Field | Rule |
|---|---|
| `expanded` | at most one row (FR-017); set from row activation and from `ocelle-disclosure-toggle` |
| `mode` | seeded on the row's first expansion in the visit (the element lives for the visit: the view keeps one element across route changes within External tools and creates a new one on entry): Custom with empty draft when `saved[tool]` is a string, else Automatic |
| `draft` | text; updated on the native `input` event and on `ocelle-form-input-change`; every edit increments `revision` |
| `revision` | number, 0 at creation |
| `testIssuedAt` | `{ candidate, revision }` when Test was emitted |
| `browseIssuedAt` | `{ revision }` when Browse was emitted |
| `lastBrowsedSeq`, `lastApplied`, `lastReset`, `lastExpandSeq`, `lastSpokenSeq` | the last values acted on (0 at creation) |
| `testedOk` | true only when `rows[tool].test` is `ok` with an `available` observation, its candidate equals the current draft, and `revision === testIssuedAt.revision` (FR-018, FR-037) |

Rules:

- Apply submittable iff `mode === 'custom'`, `draft !== ''`, `testedOk`, `rows[tool].pending === null` and
  `!patchPending`. Test submittable iff the draft is non-empty in Custom (always in Automatic) and the row has no
  pending test of the same candidate.
- A new `browsed.seq` becomes the draft (untested, `revision` incremented) only when `mode === 'custom'` and either
  `revision === browseIssuedAt.revision`, or no Browse was emitted and `revision === 0` (a draft never edited, the
  data-seeded story case of FR-027); otherwise it is ignored.
- A new `applied` value clears the draft (stays Custom, focus to the draft field); a new `resetToAutomatic` value sets
  Automatic and discards the draft (focus to the mode choice).
- A new `expandSeq` expands `expandTool` (none when the inventory has no row for it); later inventories do not change
  `expanded`.
- `busy` for a control whose own request is pending; `disabled` for the empty or untested gates.
- Controls render only when `offerAction(observation, capabilities, action)` allows them; Rescan only with
  `tools.scan`; never a setup-guidance control.
- `intentDetail(action, tool, mode, draft)` returns the exact detail of each fired intent, built from 030's constants
  (`contracts/external-tools-screen.md` § Events); the element dispatches only what it returns (FR-028).

## Copy (owner: `packages/mission-ui/src/logic/external-tools-copy.ts`)

The element alone turns announcement keys, failure codes and statuses into words; the shell passes keys and codes.
The wording is fixed in `contracts/external-tools-screen.md` § Copy (FR-038).

Announcement keys: `test-available`, `test-not-available` (with `observation`), `test-automatic` (with `observation`),
`test-failed` (with `code`), `apply-done`, `apply-failed` (with `code`), `reset-done`, `reset-failed` (with `code`),
`rescan-done`, `rescan-failed` (with `code`), `browse-failed` (with `code`).

Status keys (`statusKey(observation)`, first match wins): `permission-denied` (reason `permission-denied`),
`incompatible`, `unavailable-required`, `unavailable-optional` (availability `unavailable` by the observation's
`requirement`), `pending`, `untested`, `available`. Each has its own label (spec FR-015, US3 AS2).

Viewing-impact text (`impactText(observation)`): the impact value comes from 030's `viewingImpact`, never computed
here; `none` and `unknown` have a sentence each, `reduced` and `blocked` a lead followed by the cause of the status
key. A Spec Kit CLI row (030's tool constant) with impact `reduced` or `blocked` adds the files-only sentence (FR-016).

Presentation copy (FR-014, FR-015, FR-018, FR-035; wording in the contract's § Copy "Presentation"):

- `scanLabel(scan)`: one label per 030 scan state `never`, `running`, `partial`, `complete`, four distinct labels;
- `lastScanText(lastCompletedScanAt?)`: the inventory's value as given, or the no-completed-scan text when absent;
- `totalsText(totals)`: one label per member of 030's `inventoryTotals` (`available`, `attention`, `untested`),
  never counted here;
- the scope statement shown before Apply;
- `savedText(saved, tool)`: the saved location (a string), none saved (`null`), or unknown (`'unknown'`);
- the loading text (view state `loading`) and the empty-state text (view state `empty`); the loading text equals no
  scan-state label, so loading does not look like a scan state.
