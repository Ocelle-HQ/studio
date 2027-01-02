# Research: Settings navigation and the External tools screen

Inputs: the approved spec (gate `9ceac516`), spec check 3 (`reviews/spec/check-3.md`) with the operator's answer
SPEC-3-01 = (b), mission 030's design at `0fc34d08` (plan approved, OQ-1 = yes), read with `git show` only, and plan
squad round 1 (`reviews/plan/round-1/refute.md`) with the operator's fork decisions. File references are to `main` at
`d4d06504` unless they name 030.

## R1. What 030 delivers that this mission calls

- **Decision**: consume exactly these 030 exports, and nothing else:
  - from `@moes-media/mission-shell/shell` (030 `src/settings/host-settings.ts`, `src/core/late-results.ts`):
    `safeCapabilities`, `safeReadToolInventory`, `safeReadPreferences`, `safeTestTool`, `safeBrowseExecutable`,
    `safeApplyPreferencesPatch`, `safeRescanTools`, `createLateResults`, and the types `SettingsResult`,
    `RequestEnvelope`, `PatchDetail`, `TestToolRequest`, `BrowseRequest`, `CapabilitySet`, `LateResults`. Inside the
    shell package, `src/settings/**` imports them from their modules (`../settings/host-settings`,
    `../core/late-results`), as 030's own files do;
  - from mission-ui's settings vocabulary (030 `src/contract/settings/`): the vocabulary types, the literal constants
    (capability names, tool ids, intent names, failure codes, subject names), `decodeIntentPayload`, `viewingImpact`,
    `inventoryTotals`, `offerAction`, `offeredActions`, `isAbsoluteLocation`;
  - from `@moes-media/mission-shell/testing`: `settingsFixtures` and `createSettingsFixtureHost`.
- **Import paths (030 research R4, plan D6)**: the mission-ui root registers every element and imports the removed
  `@spec-kitty/*` packages, so it does not load in Node. Therefore:
  - every runtime import of the vocabulary in Node code (`packages/mission-shell/src/settings/**`,
    `src/testing.ts`, `src/client/settings-controllable.ts`, `test/logic/**`) uses the deep path
    `@moes-media/mission-ui/src/contract/settings/index`;
  - the pure screen modules of this mission (`packages/mission-ui/src/logic/external-tools-*.ts`, R7) import the
    vocabulary relatively (`../contract/settings/index`), and tests import them by their file path, written as a
    relative specifier from the test (`../../../mission-ui/src/logic/external-tools-row` and so on; never the
    mission-ui root, and not the bare `@moes-media/mission-ui/src/...` form, which the story tooling's FR-018 rule
    does not count; R9 "Scaffolds and import specifiers"). 030's vocabulary, present at every phase base, keeps the
    deep path above;
  - the element imports the vocabulary relatively (`../../contract/settings/index`);
  - `src/{core,controller,intents}` of mission-shell import mission-ui only with `import type` (layering);
  - `src/controller/**` and `src/ui/**` never write the deep contract path: 030's `settings-surface.test.ts` scans
    their text (and `Shell.svelte`'s) for `contract/settings`, `host-settings`, `late-results`, `settings-fixture`,
    the seven `safe*` names and `createLateResults`. They take 030's vocabulary types (for example `IntentName` in
    `src/controller/settings-port.ts`) only with `import type` from the mission-ui root `@moes-media/mission-ui`,
    which re-exports the vocabulary (`packages/mission-ui/src/index.ts`) and is erased at compile time, so Node never
    loads the root; this passes the guard, the layering lint and svelte-check (architecture execution receipt 3,
    disposable probe). The 029 view types keep their own deep path
    `@moes-media/mission-ui/src/logic/external-tools-types`, which holds no scanned text. No comment in those
    directories names a scanned text either;
  - only the Svelte view and the element use the mission-ui root at runtime.
- **Module-graph check**: a new logic test `test/logic/settings-module-graph.test.ts` walks the imports of
  `src/settings/session.ts`, `src/client/settings-controllable.ts` and of mission-ui's `src/logic/external-tools-*.ts`
  and asserts that none reaches an `elements/` module, `lit` or `@spec-kitty/*` (positive control: the walk of
  mission-ui `src/index.ts` does reach `elements/`). The walk follows runtime edges only: it skips `import type` and
  `export type` declarations and type-only specifiers, which are erased at compile time (data-model has
  `src/settings/**` import mission-ui types type-only); a planted fixture with one `import type` edge to an `elements/`
  module and one runtime edge proves the walk skips the first and follows the second. It follows 030's settings-module-graph assertion
  (`settings-parity.test.ts`) and does not edit 030's test.
- **Rationale**: 030's "Consumer surface for mission 029" and its plan D12 name these as the public surface; FR-030
  forbids anything more. Following the root import literally would crash the CI-gated logic project on import (squad
  PLAN-CORRECTNESS-1-002).
- **Alternatives**: calling the new `ShellHost` members directly (rejected: 030 makes the guarded entry points the only
  callers, and its `settings-surface.test.ts` asserts it).
- **Entry condition and known 030 gaps**: phase 1 starts only after 030 is merged to `main` and `main` is merged into
  this branch (no rebase). Task T001 of phase 1 records the landed 030 commit and diffs its exports, the `options` of
  `createSettingsFixtureHost`, the place of the OQ-1 check in `safeApplyPreferencesPatch`'s check order and how
  `accept` tells project-bound from project-independent subjects (the binding passed to `issue`) against this
  section. A difference that needs a contract addition stops the phase and returns to triage (FR-030).

## R2. Where the settings logic lives (shell layering)

- **Decision**: a new pure TypeScript **settings session** in `packages/mission-shell/src/settings/`
  (`session.ts`, `sections.ts`, `subjects.ts`, `external-tools.ts`) owns everything that needs settings literals or
  030 runtime functions: the section offer, the known tool ids, capability resolution, the late-result helper, the
  External tools reads and the intent-to-entry-point mapping. The controller (`src/controller/`) talks to it only
  through a structural interface `SettingsPort` declared in `src/controller/settings-port.ts` (types only), injected
  through a **controller-only** option `ShellControllerOptions.settingsPort` (not part of `ShellOptions`, like
  `afterRender`).
- **Who creates the session**: `src/ui/MissionShell.svelte`, next to the controller, in the same `untrack` block, from
  `options.host` and `options.settings`; it passes the session as `settingsPort` and releases it in `onDestroy`.
  `src/ui/mount.ts` does not create the session (it only mounts `MissionShell`, and forwards `setClient`'s new
  `projectId` argument, R4), so a Svelte host that renders the exported `MissionShell` gets Settings exactly as
  `mountShell` does (squad PLAN-SVELTE-1-003).
- **Rationale**: the layering block of `eslint.config.mjs` (lines 476-500) forbids runtime imports of
  `@moes-media/mission-ui` in `src/{core,controller,intents}`, and `lint:data-driven` forbids spelling settings
  literals outside mission-ui's `contract/settings/`. `src/settings/` is outside the layering block (030 already puts
  `host-settings.ts` there with runtime imports). Injection mirrors `scheduler` and `clock`, so the controller stays
  testable in Node with a fake port; composition tests (R9) also wire the real session.
- **Alternatives**: (a) import settings constants into `core/routes.ts` (rejected: breaks layering); (b) put the
  External tools state in the Svelte view (rejected: untestable in the CI-gated Node project, see R9); (c) create the
  session in `mount.ts` (rejected: it would have to cross public `ShellOptions`, and Svelte hosts would get none).
- **030 guard**: 030's landed `test/logic/settings-surface.test.ts` ("SC-003 (mount half)") reads every file of
  `Shell.svelte`, `src/ui/**` and `src/controller/**` and fails if its text contains `contract/settings`,
  `host-settings`, `late-results`, `settings-fixture`, a `safe*` entry-point name or `createLateResults`. It matches
  by text, not by module edge. This design keeps it green with no amendment: only `src/settings/**` calls `safe*`
  and imports the deep contract path; `MissionShell.svelte` imports the session factory `createSettingsSession` from
  `../settings/session` (no scanned text); `src/controller/settings-port.ts` and `src/controller/snapshot.ts` take
  030's vocabulary types with `import type` from the mission-ui root and the view types from
  `@moes-media/mission-ui/src/logic/external-tools-types` (R1). T001 records the landed guard form; no task edits
  030's test (R13).

## R3. Route grammar

- **Decision**: one new destination `{ screen: 'settings'; section: SettingsSection; tool?: string }` in
  `core/routes.ts`, with `SettingsSection` = `general | appearance | tools | diagnostics | project | dashboard-layout`
  and layout `settings`. Canonical routes: `/settings/general`, `/settings/appearance`, `/settings/tools`,
  `/settings/tools/<tool>`, `/settings/diagnostics`, `/settings/diagnostics/<tool>`, `/settings/project`,
  `/settings/dashboard-layout`.
- **Pure results for non-canonical settings routes** (squad PLAN-CORRECTNESS-1-006, -007): `normaliseRoute` returns,
  beside `destination` and `canonical`, an optional `settings` resolution marker:
  - `/settings`, an unknown section, an extra segment, a trailing slash, an empty segment or bad percent-encoding
    under `/settings/`: `destination = { screen: 'settings', section: 'general' }` (provisional: the first section in
    sidebar order), `canonical: false`, `settings: 'landing'`. The controller replaces the provisional section with the
    actual landing section from the offer (FR-002);
  - `tools` or `diagnostics` with a tool segment that fails the syntax `^[a-z][a-z0-9-]{0,63}$` (for example
    `/settings/tools/Git`): `destination = { screen: 'settings', section }` without a tool, `canonical: false`,
    `settings: 'section'`. This is the same result as an unknown tool id (FR-003); the regex only bounds what reaches
    `isKnownTool`;
  - a syntactically valid tool segment keeps the tool in the pure result; membership is checked by the controller
    through `SettingsPort.isKnownTool` (unknown id → the section without a tool, one replace).
  - The public `parseRoute(route, mode)` returns `normaliseRoute(...).destination`, so for a non-canonical settings
    route it returns the provisional destination above; its documentation says so. Non-settings routes keep their
    results unchanged (the Missions fallback still applies to every route outside `/settings`).
- **Rationale**: section slugs are this mission's own vocabulary, not 030 literals, so they may live in core; tool ids
  are 030 literals and are checked through the port. The marker lets the controller tell "landing" from "this
  section" without core seeing the offer, and keeps `parseRoute` total and pure.
- **Alternatives**: `/settings?section=` (rejected: the grammar has no query part today); tool ids as a route-level
  enum in core (rejected: data-driven lint); routing every unparsed settings route to Missions (rejected: FR-002).

## R4. Capability wait, project state and project identity (FR-007, FR-033, operator fork F1 = a)

- **Project identity source**: `ShellOptions` and `ShellControllerOptions` gain `projectId?: string`, and
  `ShellController.setClient` / `MountedShell.setClient` gain an optional third argument `projectId?: string`
  (`setClient(client, route?, projectId?)`). The client and its project identity change together. It is not a
  `ShellHost` member and not a contract addition (FR-030); it is a shell mount option (`contracts/shell-options.md`).
- **Controller terms**: a project is **open** exactly when the controller's `client !== null`. The **binding** of a
  project-bound request (030 FR-026 table: inventory read, snapshot read, test, rescan) is the given `projectId` when a
  project is open and an identity was given, and none otherwise (no client, or an older caller that gives no
  identity). The project state is never **unknown** in the controller: it is known synchronously at construction and
  at each `setClient`. So FR-033's project wait resolves at once; only the capability wait can hold a settings route
  (spec Assumptions).
- **Project change**: any `setClient` call while External tools is shown (a different client or identity) calls
  `SettingsPort.projectChanged(binding)` (data-model § Transitions).
- **Capability wait**: the controller keeps a **pending settings route** while `SettingsPort.offer()` is `'pending'`
  (the first `safeCapabilities` call has not settled). It shows the `settings` layout in view state `loading`, mounts
  no Settings action, sends no notification, and on resolution runs the ordinary resolution once (no notification when
  canonical, one replace when it falls back, FR-002). Routes outside Settings never wait.
- **Null-client coercion** (squad PLAN-ARCHITECTURE-1-005): today `coerce` (`shell-controller.ts:240-242`) sends every
  non-picker destination to `projects` for a null client on the desktop. Settings destinations are exempt: with a null
  client a settings destination stays in Settings, and a project section falls back to the landing section through
  the offer (`projectOpen: false`). The dashboard's "No project is open." shell error applies to non-settings layouts
  only. Every existing null-client route keeps its result, and the existing null-client tests stay unchanged.
- **Capabilities are resolved once per mount** (they describe the host, not the project). `setClient` does not
  re-resolve them; it recomputes the offer (project open or not).
- **Rationale**: 030 needs the open project's identity for the envelope and for `accept(subject, result,
  currentProject)`, and its snapshot rule requires `project.projectId` to equal the echoed identity; nothing in the
  shell holds that identity today. 030 defines no capability timeout and the spec adds none.

## R5. Return point and focus restore (FR-005, FR-031, FR-032; operator forks F2 = a, F3 = a)

- **Decision**: split by layer. The controller keeps the return **destination** and a monotonically increasing
  `returnToken` in the snapshot; it decides where close and Back go. The view keeps the **focus target**:
  `src/ui/focus-return.ts` records the deep active element (walking `shadowRoot.activeElement`) synchronously in the
  snapshot subscriber when the token changes, before Svelte flushes the DOM. That is the element focused when Settings
  was entered: for entry by the Settings action, the action itself, which stays mounted in the top bar (spec FR-005 as
  amended). After `tick()` on arriving at the return destination it focuses that element if it is still connected and
  focusable, otherwise it calls the frame's public `focusContent()` (the main content region, spec FR-005, FR-032).
  Arriving outside Settings at a destination other than the return destination calls `focusContent()`.
- **Pure part**: `focus-return.ts` exports a pure decision `focusPlan({ arrivedIsReturn, recorded: { connected,
  focusable } | null })` → `'recorded' | 'content'`, imported by a Node logic test; the DOM part (recording, focusing)
  is tested in the browser (R9).
- **Frame**: `sk-mission-shell`'s `focusContent()` (today `private`, `sk-mission-shell.ts:533`) becomes a public
  method, additive, in phase 2, recorded in the manifest, the generated `elements.d.ts` and the changelog (R6).
- **Settings navigation closes the overlay** (squad PLAN-A11Y-1-001): the frame closes its drawer and flyout only on
  `sk-navigate`, and the settings sidebar's items are handled by the controller, which emits none. So every settings
  navigation started from the settings sidebar or the External tools screen (a section item, the back item,
  `studio-open-diagnostics`) sets `drawerOpen` and `flyoutOpen` to false in the controller, the same as the frame's
  `navigate` reason. Focus then goes to the main content region for a section switch, and to the FR-005 target for
  close.
- **Rationale**: the controller has no DOM; the shell does no focus management today (survey: none in
  `mission-shell/src`). `controller.subscribe` callbacks run synchronously on emit, so the old focus is still in place
  when the token changes. The mission screen is re-created per destination (`MissionShell.svelte:100`), so an
  in-screen element would never survive the visit; restoring to the invoker is the standard pattern.
- **Tests enter by keyboard**: the browser focus tests reach the Settings action with real keyboard input (Tab to the
  action, then Enter), not a scripted `click()` (squad PLAN-A11Y-1-008).
- **Alternatives**: track the last in-content element and re-find it after re-mount (fork option b, not chosen); keep
  the previous screen mounted and inert (fork option c, not chosen); keep the element in the controller (rejected:
  DOM in a pure module).

## R6. The settings frame inside today's `sk-mission-shell`

- **Decision**: add one layout value `settings` to `sk-mission-shell` and to mission-ui's `ShellLayout`
  (`src/shell-types.ts`), additive (FR-012). In that layout the frame draws, at every tier (sidebar, icon column,
  flyout and drawer), no nav items (the footer item included), no rail or drawer rail strip, no project or mission
  head of its own, and no section navigation landmark (no empty `<nav aria-label="Section navigation">`). It
  renders the `sidebar-section` slot as the sidebar's content at the expanded tier, in the flyout at the collapsed
  tier and in the drawer at the mobile tier, with the sidebar label "Settings sidebar".
- **Collapsed-tier flyout toggle** (squad PLAN-A11Y-1-002): in layout `settings` the icon column holds one
  frame-owned button, the settings flyout toggle, with the accessible name "Settings sections", `aria-expanded` and
  `aria-controls` following `flyoutOpen` and the flyout's id. It is an `ocelle-button` (constitution V: a primitive
  the design library provides is rendered with its element; `ocelle-button` moves `aria-expanded` and
  `aria-controls` onto its inner control), and `sk-mission-shell.ts` imports `@ocelle/elements/ocelle-button.js` to
  register it. The frame's other controls stay `sk-button` from `@spec-kitty/elements` until #14 moves the frame onto
  `ocelle-app-shell`; phase 2's evidence records this mixed state for #14's migration. It activates with Enter and Space and dispatches the
  frame's existing flyout toggle event (no new event). The frame's flyout trigger (`currentIcon()`, in
  `shell-overlays.ts`) returns it in layout `settings`, so Escape and outside-close return focus to it. The toggle is
  rendered in the icon column (`renderIconColumn`, `shell-parts.ts`); in layout `settings` that column carries no
  section navigation landmark.
- **Toggle `aria-controls` against a flyout rendered only while open** (analysis I1): `ocelle-button` moves
  `aria-controls` off the host onto its inner control and resolves the ids in its own tree only when the attribute is
  set and when it connects; ids that do not resolve stay empty. The frame renders the flyout only while it is open
  (`renderFlyout` returns `nothing` when closed) and after the icon column, so a reference set in the template
  would resolve at connect against no flyout and would not be re-set by Lit when the flyout appears (the binding's
  value is unchanged and the host keeps no copy). Decision: the flyout container (`[data-flyout]`, `renderFlyout` in
  `shell-overlays.ts`) gets a fixed id, `shell-flyout` (in the shell's shadow root, the toggle's own tree), and the
  toggle's `aria-controls` is not bound in the template. After every render at the collapsed tier in layout
  `settings` (the shell's `updated()`, so also when a tier change creates a new toggle), the frame sets the toggle's
  `aria-controls` attribute imperatively: the flyout's id while open (the flyout is in the DOM by then, so it
  resolves) and the empty value while closed (which clears it, so it never names a removed element).
  Tests assert the inner control's `ariaControlsElements` (the flyout element while open, `null` while closed), not
  the host attribute, which `ocelle-button` does not keep.
  - *Alternatives*: (a) keep the flyout container rendered and hidden while closed so the reference resolves at
    connect (rejected: it changes the frame's flyout rendering for every layout, which is #14's to replace with
    `ocelle-app-shell`, and the hidden container would need its own exclusion from focus and the accessibility
    tree); (c) drop `aria-controls` and rely on `aria-expanded` (rejected: the toggle would no longer name the
    region it opens, which R6 and plan D6 give it; the chosen way keeps that at the cost of one attribute write per
    render).
- **Sidebar composition**: the shell composes the sidebar in `src/ui/SettingsSidebar.svelte` and slots it into
  `sidebar-section`:
  - one `<nav aria-label="Settings">` landmark;
  - two groups, each a list (`<ul>`) labelled by its heading through `aria-labelledby`; headings are level 2 (below
    the page's main heading): "Application" (General, Appearance, External tools, Diagnostics) and the project group,
    whose heading is the open project's full name from the shell's existing project chrome read ("Project" until that
    read answers); long names wrap, with the full name in the heading text;
  - one `ocelle-nav-item` per offered section, with `href` set to `routeHref` of the section's destination
    (`#/settings/<section>`, the `#`-prefixed form every existing shell nav item uses, `navigation.ts`), `label`, and
    `current="page"` on the current one;
  - a final "Back to missions" / "Back to projects" `ocelle-nav-item` whose `href` is `routeHref` of the close target
    (`#` followed by `closeRoute`). It is a link and activates with Enter (spec FR-031 as amended, operator fork
    F4 = c).
  The Svelte component intercepts the items' activation (`preventDefault`) and calls the controller with the canonical
  destination, emitting no `studio-` event (FR-034); `routeChanged` carries the canonical route, as for every other
  destination. Because `ocelle-nav-item` passes `href` unchanged to its inner `<a>`, an activation the interception
  does not catch (a modified or middle click, open in a new tab) stays in the shell's `#` route space and never loads
  a document path: the shell never navigates its window (`navigation.ts`).
- **Settings action**: an `ocelle-button` with `aria-pressed`, accessible name "Settings", in the existing
  `top-bar-actions` slot (`src/ui/SettingsAction.svelte`); a button, so Enter and Space.
- **Registration**: Ocelle elements define themselves only when their module is imported (for example
  `dist/ocelle-nav-item.js` calls `define` at load), and no shell source imports `@ocelle/elements` today. Each module
  that renders an Ocelle element imports its exact export for registration: `SettingsAction.svelte` imports
  `@ocelle/elements/ocelle-button.js`, `SettingsSidebar.svelte` imports `@ocelle/elements/ocelle-nav-item.js`, the
  frame imports `@ocelle/elements/ocelle-button.js` for its toggle, and the screen element imports the export of each
  `ocelle-*` element it renders (never the package root). The browser tests do not import `@ocelle/elements`
  themselves; they import only the component or element under test and assert `customElements.get(<tag>)` is
  defined, so a missing registration import fails them.
- **Pure sidebar model**: `src/ui/settings-navigation.ts` (pure, like `navigation.ts`) computes the groups, items,
  current item, back-item label and its target route from the snapshot; Node logic tests import it (R9).
- **Ocelle tokens** (squad PLAN-A11Y-1-004): Ocelle elements need `@ocelle/tokens`' `tokens.css`. mission-shell gains
  workspace dependencies on `@ocelle/elements` and `@ocelle/tokens` (committed in phase 2's scaffold, before the red
  commit). The stylesheet is loaded by the mission-shell browser test setup (`test/setup/browser.ts`), which every
  supplementary browser test of this mission uses, including the External tools element's five files (T046), which
  live in `packages/mission-shell/test/shell/` (R9) and so import no stylesheet themselves. The Storybook
  preview still imports `@spec-kitty/*` and cannot load (R9); replacing its imports is #9 to #14's, and the host pages
  are #79 and #85's (plan Risks).
- **Changelog**: `packages/mission-ui/CHANGELOG.md` is created with entries for the additive `settings` layout value
  (phase 1), the settings flyout toggle and the public `focusContent()` (phase 2) and the new element (phase 4)
  (FR-012).
- **Rationale**: `ShellNavItem` has no groups (`shell-types.ts:27`) and the frame renders it with `sk-shell-nav-item`,
  not Ocelle; the triage asked for an Ocelle-built sidebar in today's sidebar region (Q2 = c). `ocelle-nav-item` is a
  link (`href`, `label`, `current`, `compact`; no events). `ocelle-button` supports `aria-pressed` (vendored
  manifest).
- **Alternatives**: (a) reuse the `project` layout with no nav items (rejected: wrong sidebar label "Project sidebar",
  project head and footer shown); (b) extend `ShellNavItem` with groups (rejected: still renders non-Ocelle items and
  widens a mission-ui type #14 will replace); (c) the back item as an `ocelle-button` (fork option a, not chosen).
- **Consequence**: `packages/mission-shell/package.json` and `pnpm-lock.yaml` change (two workspace dependencies);
  `SettingsAction.svelte` and `SettingsSidebar.svelte` carry the registration imports of `ocelle-button` and
  `ocelle-nav-item` (T022), the frame that of `ocelle-button` (T021; the toggle and the flyout id in `shell-parts.ts` and
  `shell-overlays.ts`, the registration import and `updated()` in `sk-mission-shell.ts`), the screen element those of its Ocelle elements
  (T043); `pnpm vendor:check` unaffected. `scripts/typings.mjs` reads only mission-ui's manifest, so Ocelle attributes used in
  the new Svelte files are not type-checked (plan Risks).

## R7. The External tools screen element

- **Decision**: one Lit element `studio-external-tools-screen` in
  `packages/mission-ui/src/elements/studio-external-tools-screen/`, built from `ocelle-disclosure` (rows),
  `ocelle-status-indicator` and `ocelle-pill-tag` (status, with text), `ocelle-facts`/`ocelle-fact` (role, version,
  source, location, viewing impact), `ocelle-segmented-choice` (Automatic/Custom), `ocelle-form-input` (draft),
  `ocelle-button` (Browse, Test connection, Apply, Reset to automatic, Rescan), `ocelle-notice` (failures, scope
  statement), `ocelle-metric` (totals), `ocelle-empty-state` (never scanned, read failed), `ocelle-link`
  (Diagnostics). It takes all data as properties (`contracts/external-tools-screen.md`) and emits only the 030
  intents. Expansion state, the mode choice and the draft text are internal UI state of the element (like an input's
  value). **No new event** is added (FR-030).
- **Pure modules** (operator fork F5 = a): the element's decisions live in pure modules under
  `packages/mission-ui/src/logic/` that a CI-gated Node test can import by a relative file path (R1); the element
  only renders their results and wires events:
  - `external-tools-types.ts`: `RowState`, `TestCandidate`, `TestOutcome`, `RowFailure`, `ScreenNotice`,
    `Announcement`, `AnnouncementKey`, `SavedLocations`, `ExternalToolsView` (data-model). Declared here, exported from
    `packages/mission-ui/src/index.ts` (phase 4, for `typings.mjs` and hosts), and imported by the shell with
    `import type` from the deep path `@moes-media/mission-ui/src/logic/external-tools-types` in every phase, never
    from the root (R1; the root does not export them before phase 4; squad PLAN-SVELTE-1-007);
  - `external-tools-row.ts`: the row model — mode seeding, edits and `revision`, `testIssuedAt`, `browseIssuedAt`,
    `testedOk`, Test/Apply/Reset/Browse submittable, which controls render (through `offerAction`), the browse rule,
    the `applied` and `resetToAutomatic` reactions, the `expandSeq` rule, busy versus disabled, the focus target
    after a result, and `intentDetail(action, tool, mode, draft)`, the exact detail of each fired intent from 030's
    constants (the element only dispatches it, so FR-028's payloads are asserted in Node; analysis G3);
  - `external-tools-copy.ts`: the one copy table (failure code × request kind, announcement keys, status labels
    keyed by availability, requirement and the `permission-denied` reason, the viewing-impact text from 030's
    `viewingImpact`, the Spec Kit CLI files-only sentence, and the presentation copy: scan-state labels, last
    completed scan, totals labels, the "this device" scope statement, saved-location texts, loading and empty-state
    texts) and the place of each failure (FR-014 to FR-016, FR-018, FR-035, FR-038; analysis I1, G1).
- **Consequence for FR-037/FR-018** (Apply gate): only the element knows the current draft, so the element applies
  FR-037 and the edit rule of FR-018 (any edit drops the draft's tested state, even back to an earlier value). The
  shell's defence is the check it can make (spec FR-018 as amended): it sends a device patch for an Apply intent only
  when the intent's location equals the candidate of the row's latest accepted test, that test answered `available`,
  no newer test of that tool was issued since, and no device patch is pending.
- **Edits** (squad PLAN-LIT-1-003): `ocelle-form-input-change` fires only on a committed change, so the element updates
  `draft` and `revision` on the native `input` event (composed, retargeted to the `ocelle-form-input` host, value read
  from the host's `value`) as well as on `ocelle-form-input-change`; Test and Apply read the host's current value.
- **Containing Ocelle events** (squad PLAN-LIT-1-002): Ocelle's own events bubble and are composed. The element stops
  the propagation of every `ocelle-*` event at its render root (one listener per event name), so only the six 030
  intents leave it.
- **Disclosure toggles** (squad PLAN-LIT-1-008): the native disclosure toggle (find in page, `element.click()`) opens a
  row by itself. The element listens for `ocelle-disclosure-toggle` on each row, sets `expanded` from it (open → this
  tool, closing the others; close → none) and stops the event.
- **Apply success and per-visit values** (squad PLAN-CORRECTNESS-1-008, -011): `RowState.applied` counts accepted
  successful device patches that set the tool; when it changes the element clears the draft and stays in Custom. The
  session resets the visit's values on `enterTools` (announcements, every `RowState`, `expandSeq` baseline), so a
  fresh element on re-entry sees no value from the last visit.
- **Busy and disabled** (squad PLAN-A11Y-1-003): a control not submittable because its own request is pending (Test,
  Browse, Apply and Reset while a device patch is pending, Rescan) carries `busy` (keeps focus, `aria-busy`);
  `disabled` is used only for gates that do not follow from the user's own activation (empty or untested draft).
  Focus after results: after a successful Apply focus moves to the draft field; after a successful Reset to the mode
  choice (Automatic); a cancelled browse keeps focus on Browse.
- **Announcements** (squad PLAN-A11Y-1-006, PLAN-CORRECTNESS-1-010): the screen's polite live region is the only
  announcing channel; `ocelle-notice` is used without `announce`, and failures are not mirrored into
  `ocelle-form-input`'s `error`. The element speaks, in `seq` order, every announcement with a `seq` greater than the
  last it spoke, clearing the region before each, so identical texts are spoken again.
- **Fixtures** (squad PLAN-LIT-1-005): the element's stories and tests use element-local synthetic data
  (`fixtures.ts` in the element folder, typed by the vocabulary, excluded from the manifest); 030's fixture host is
  used only by mission-shell stories and tests (mission-ui does not depend on mission-shell).
- **Rationale**: constitution I and V; every primitive exists in the vendored Ocelle build (checked against
  `vendor/ocelle/elements/custom-elements.json`). Keeping the draft inside the element until an intent avoids a new
  "draft changed" event, which FR-030 would forbid.

## R8. Stale results and pending state (FR-020, FR-021, FR-036, FR-037, FR-040)

- **Decision**: subjects are encoded as `<intent-or-capability>:<target>` in `src/settings/subjects.ts` from 030
  constants: `settings.read`, `tools.observe` (inventory read), `studio-tools-rescan`, `studio-settings-patch:device`,
  `studio-tool-test:<tool>`, `studio-tool-browse:<tool>`. Every accepted result additionally passes the session's own
  checks: inventory answers carry the issue order of their request and only the newest issued inventory (read or
  rescan) is shown (FR-036); one device patch at a time across rows (FR-040); answers whose visit ended are settled
  but not shown or announced (SPEC-3-05). The session delivers each accepted test answer to `rows[tool].test` and
  each accepted successful browse to `rows[tool].browsed`.
- **Element checks**: a test result counts for the draft only when its candidate equals the row's current draft
  (FR-037), and a browse answer becomes the draft only when the row is still in Custom mode and its draft was not
  edited since the browse was issued (FR-023, SPEC-3-04). Both are the element's (`external-tools-row.ts`), because
  only it sees edits (squad PLAN-LIT-1-007).
- **Rationale**: the helper alone accepts the latest request for a subject; the inventory has two subjects and the
  test check is about the draft, not the request.

## R9. Where each check runs (CI is lean; dormant gates; operator forks F5 = a, F6 = a, F9 = a)

- **Red evidence is CI-gated Node tests**: mission-shell's `logic` project
  (`pnpm --filter @moes-media/mission-shell test:logic`, "Gate: mission-shell"), and the story tooling's `node` suite
  for root `scripts/*.test.mjs` (`tooling/speckit/bin/story-test.sh`; phase 4's `scripts/check-manifest.test.mjs`,
  "Test seam for the gate" below). `red.sh` and `tdd-check` record only these: mission-shell tests outside
  `test/logic/` run under
  svelte-check only, and mission-ui test paths have no runner at all (`story-suites.mjs` `runnerOf()` returns `null`
  for `packages/mission-ui/test/*.test.ts`), so a changed mission-ui test file anywhere in a phase range makes
  `story-test.sh` exit 2 for `red.sh` and `tdd-check.sh` (`docs/development-workflow.md` "Known limitations").
  Consequently no phase of this mission changes a file in `packages/mission-ui/test/` (story-runner amendment,
  operator option b). Every phase therefore puts its decisive behaviour in pure modules with red
  tests in `packages/mission-shell/test/logic/`:
  - routes, the controller's settings navigation, the section offer, the null-client exemption, overlay closing on
    settings navigation, the pure sidebar model (`src/ui/settings-navigation.ts`), the focus decision
    (`focusPlan`);
  - composition of the real `createSettingsSession` with `createShellController` on 030's fixture host and the
    controllable host (US2 AS5 absent/throwing/malformed capabilities, US2 AS7 held then granted or empty, FR-008 offer
    change on `setClient`, one External tools entry read); the fake port is kept for controller-only edge cases;
  - the settings session (reads, decode first, intents, refusals, stale results, pending, project change,
    announcements as data);
  - the element's row model and copy table through their relative file paths (R1; `external-tools-row`,
    `external-tools-copy`);
  - the intent table forwarding and `openDiagnostics`;
  - the module graph (R1) and the element manifest (it declares exactly the five fired intents and no
    `studio-open-setup-guidance`).
- **Success criteria split**:
  - SC-001, SC-002 (destination and notification part) and SC-004 (shell refusal part): Node.
  - SC-005: the session carries the stale A answer, test pending, test failed or not `available`, patch pending,
    and A to B with a newer test issued; the row model (Node, relative path) carries any edit, edit back to A, empty
    draft and mode switch.
  - SC-006: the view-model rows and totals (from `inventoryTotals`) in Node; the rendered rows and totals in the
    element's browser tests (recorded or "not run").
  - SC-009: the session's code-to-place mapping (row versus notice versus error state, and what is never shown) and
    the copy table's text per code and request kind in Node; the rendering in element browser tests.
  - SC-008: not a Node test. The diff of quickstart § Diff check is run with the real base sha (the merge base with
    `main`) and its output recorded at each phase review.
- **Supplementary browser evidence** (mission-shell `unit` project, Playwright Chromium; dormant in CI): every file is
  in `packages/mission-shell/test/shell/`, so svelte-check type-checks it in CI ("Gate: mission-shell") and the story
  tooling logs it as svelte-check-only; it is run focused on the phase commit and recorded, never counted as red
  evidence. Only files that do not load `sk-mission-shell`, the mission-ui root or `@spec-kitty/*` (no stand-in
  package for `@spec-kitty/elements`, fork F6 = a):
  - `focus-return.ts` on plain DOM and shadow roots;
  - `SettingsAction.svelte` and `SettingsSidebar.svelte` mounted alone with a fake controller, the test importing no
    `@ocelle/elements` and asserting the component registered its Ocelle element (R6) (accessible names,
    `aria-pressed`, `aria-current`, `#/` hrefs, the landmark and groups, Enter on items, Enter and Space on the
    action, the current marker's visible inline-start border and a focused control's outline with tokens loaded,
    light and dark);
  - the element without the barrel and without a test-side `@ocelle/elements` import (registration of each Ocelle
    element it renders, rendering, scan states and presentation copy, keyboard, events and payloads, the document-level event list, the
    disclosure `click()` case, typing without blur, busy focus, live-region counts, light and dark), in
    `packages/mission-shell/test/shell/studio-external-tools-screen.{render,states,editing,a11y,events}.test.ts`
    (T046).
- **Placement of the element's browser tests in mission-shell** (checked 2026-12-31 for the amendment):
  - *Imports*: each file imports the element module and its `fixtures.ts` by a relative specifier
    (`../../../mission-ui/src/elements/studio-external-tools-screen/studio-external-tools-screen` and `.../fixtures`)
    and the property types from `../../../mission-ui/src/logic/external-tools-types` with `import type`; never the
    mission-ui root. mission-ui has no `exports` map, so the bare deep form would resolve too, but it is not used:
    FR-018 counts only relative specifiers (below).
  - *Dependencies*: Vite and TypeScript resolve the element's own imports (`lit`, `@ocelle/elements/<tag>.js`, the
    contract) from the element's location, so through mission-ui's `node_modules`; mission-shell needs no `lit`
    dependency, and the test files must not import `lit` themselves (they create the element with
    `document.createElement`, set properties and await `updateComplete`). `@ocelle/tokens` is loaded by
    mission-shell's `test/setup/browser.ts` (mission-shell depends on it from phase 2). The `unit` project's
    `include` (`test/**/*.test.ts` minus `test/logic/**`) already covers `test/shell/`, so `vitest.config.ts` does not
    change.
  - *svelte-check scope*: `packages/mission-shell/tsconfig.json` includes `test/**/*.ts`, so the five files are
    type-checked by `pnpm --filter @moes-media/mission-shell typecheck` in CI; the element and its imports are
    already in that program through the mission-ui root that the shell's Svelte view imports, under the same
    `tsconfig.base.json` (decorator settings included), so the program gains no new compiler setting.
  - *Lint*: the layering and boundary blocks of `eslint.config.mjs` apply to `packages/mission-shell/src/**` only,
    and `lint:no-io`, `lint:data-driven` and `lint:styles` scan `packages/*/src`, so no lint rule changes; `pnpm lint`
    checks the files with the general TypeScript rules.
  - *Element-local fixtures*: mission-ui still does not import mission-shell (constitution II); only the test, in
    mission-shell, imports mission-ui files.
- **Scaffolds and import specifiers** (story tooling, `docs/development-workflow.md` "Selection" and FR-018): `red.sh`
  records a red commit only when the run exits 1, and a test that imports a missing module makes vitest and
  svelte-check exit 2. Each phase therefore starts with a scaffold commit recorded by `scaffold.sh <N>`: the phase's
  new modules with their exports and no behaviour, the `testing.ts` export a test imports, and any new package
  dependency (phase 2: `@ocelle/elements`, `@ocelle/tokens` in `packages/mission-shell/package.json` and
  `pnpm-lock.yaml`), changing no test file. A scaffold may also carry a behaviour-preserving extraction of existing
  code into a new module when a red test needs that module as its seam (phase 4: `scripts/manifest-rules.mjs`, "Test
  seam for the gate" below); the extraction keeps today's behaviour and checks, and the behaviour change lands in
  green after the red test. `tdd-check` runs the final tests on the phase base, where a new module is
  missing, and counts that run as red only when every failing import uses a relative specifier whose file the phase
  adds and the file is red on the scaffold. Hence:
  - tests import every module this mission adds by a relative specifier (a mission-ui module from mission-shell's
    tests as `../../../mission-ui/src/...`); modules present at the phase base keep their existing paths;
  - a `test/logic/` file is red on the scaffold by its failed assertions;
  - a `test/shell/` file does not run in the story tooling, so it is red on the scaffold only by a test-located
    svelte-check diagnostic: a module such a file imports is scaffolded without the members or props the file uses
    (phase 2: `SettingsAction.svelte` and `SettingsSidebar.svelte` without props, `focus-return.ts` with `focusPlan`
    only; phase 4: the element class registered under its tag without its public properties). The red commit and
    HEAD then type-check as usual.
- **"Not run" until #9 to #14** (frame-level, they mount `sk-mission-shell`, which imports the absent
  `@spec-kitty/elements`): the settings layout's tiers and one sidebar region, no horizontal scroll at 1280, 900 and
  390 CSS pixels (SC-007 layout part), the flyout toggle and Escape focus return (US1 AS5, US6 AS2-AS3), drawer and
  flyout closing on settings navigation in the frame, focus restore through the mounted shell (US1 AS1, AS6, SC-002
  focus part), the PropsHost Settings-action case, and the mounted-shell External tools flows. The phases report them
  "not run" with this reason, and they join #14's re-run list (plan Risks).
- **Frame tests handed to #14** (analysis C1, operator option c amended to option b on 2026-12-31): the frame changes
  of phase 1 (layout `settings`) and phase 2 (settings flyout toggle, public `focusContent()`) get no test file in
  this mission. Writing them in mission-ui's `sk-mission-shell` test files (the former T048 and T049) would put an
  unrunnable mission-ui test file in the phase 1 and phase 2 ranges and make `red.sh` and `tdd-check.sh` exit 2.
  Instead `handoff-14.md` states each test and its assertions (§§ A to C) and this mission's "not run" list as one
  self-contained section the orchestrator pastes on #14; #14 writes and runs them. Phases 1 and 2 report them "not
  run" with the reason above. The plan records the operator exception in Complexity Tracking.
- **Stories**: written (FR-027) and catalogued by a CI-run test (R14). `storybook-build` and `visual` are dormant, and
  `pnpm storybook` cannot start because the preview imports the absent `@spec-kitty/*` packages, so story review by
  hand and visual baselines are reported "not run" (fork F9 = a); the walkthrough is not evidence.
- **Themes**: light and dark are exercised by the supplementary browser tests above (setting `data-theme`), and by
  story-level light variants (R14); any theme case that does not run is reported "not run".
- **Rationale**: "Keep CI lean" — no new CI job. Constitution VIII: a check that did not run is reported, never passed.
- **Alternatives**: a tooling change adding a mission-ui suite to the story runner or a new exemption kind (squad
  fork F5, PLAN-TESTABILITY-1-001, its second option, not chosen); a test-only stand-in for `@spec-kitty/elements`
  (squad fork F6, PLAN-TESTABILITY-1-002, its third option, not chosen); keeping the
  element's browser tests in `packages/mission-ui/test/` (rejected by the story-runner amendment: no runner, exit 2);
  writing the frame tests in this mission's red commits (the former C1 option c, replaced by option b for the same
  reason).

## R10. Fixture host and controllable answers (FR-026)

- **Decision**: stories and tests in mission-shell use 030's `createSettingsFixtureHost`. For held, rejected and
  out-of-order answers the mission adds `createControllableSettingsHost(base)` to `@moes-media/mission-shell/testing`
  (`src/client/settings-controllable.ts`): it wraps any `ShellHost` and lets a test hold each settings member's answer
  (capabilities included) and release, reject or reorder it: capabilities, snapshot, inventory, test, browse, apply,
  reset and rescan. It can also answer any member with each FR-038 failure code and deliver an inventory of fewer
  than four rows built from a 030 fixture inventory (rows dropped, the result accepted by 030's decoder), so FR-026
  holds even if 030's committed fixtures lack such an inventory or a code (test support, not a contract addition;
  T001 records which ones 030 provides). The shell's boundary pattern list (`SHELL_BOUNDARY_PATTERNS` in
  `eslint.config.mjs`) gains `**/settings-controllable`, so only `src/testing.ts` imports it. It lands complete in
  phase 1, because the capability-wait tests (US2 AS7) need it and phase 3's tests use the other members.
- **Rationale**: 030 does not spell out deferral options; the existing `test/support` deferred client pattern does the
  same for mission reads. Exporting it from `./testing` lets stories show the loading and testing states.

## R11. Spec deltas (operator-decided inputs, applied by plan squad round 1, fixes 1)

The approved spec predated two inputs; round 1's fix step applied them to `spec.md`:

1. **SPEC-3-01 = (b)** (operator): the screen emits the draft as is; the shell decodes every intent detail with
   `decodeIntentPayload` before any capability check or host call (FR-020). A `studio-tool-test` candidate location
   that fails 030's absolute-location rule decodes as `invalid-value`: no request, and the row shows `invalid-value`
   (test), "the location is not an absolute location." (FR-038 row, the relative-draft edge case, SC-009). Any other
   detail that does not decode is refused with no host request and nothing shown; for `studio-open-diagnostics` that
   includes an unknown tool id (FR-039).
2. **Notes SPEC-3-02 to 3-05**: recorded in the spec's Assumptions, and, where they contradicted a MUST, applied to the
   requirement itself (squad PLAN-CORRECTNESS-1-014):
   - 3-02: the OQ-1 rule comes from 030's `approvals.md` at `0fc34d08`; SC-009's "write without `tools.edit-path`"
     set is built in the test through `createSettingsFixtureHost`'s capability option (Assumption).
   - 3-03: Test connection in Automatic mode sends `{ kind: "automatic" }`; its result shows in the row's test area
     ("Automatic resolution: <status>") and never affects Apply (Assumption).
   - 3-04: a browse answer is applied only when the row is still in Custom mode with a draft unedited since the
     browse was issued; otherwise it is ignored and not announced (FR-023, FR-022, Assumption).
   - 3-05: results that arrive after the visit ended are settled but neither shown nor announced; a device patch
     still pending on re-entry keeps Apply and Reset unavailable until it settles; re-entry reads again (FR-022,
     Assumption).
3. **FR-018's shell check** (R7): stated in FR-018 as the check the shell can make; the "any edit" rule is the
   screen's.
4. **Squad round 1 forks** (operator): FR-005, FR-032, US1 AS1, SC-002 (focus target is the element focused at entry;
   fallback the main content region; F2 = a, F3 = a); FR-031 (the sidebar back item is a link, Enter only; F4 = c);
   FR-027 (the tested state is covered by interaction tests, the untested draft story is seeded from data; F8 = b);
   FR-004 and SC-003 (named amendments of three kinds: pinned-set extensions, the trailing optional `projectId` of
   `setClient`, the one allowed guard edge; R13, squad verify 1); the project identity source and project state (F1 = a,
   Assumption, R4).

## R12. Intent names: where they are spelled and the manifest gate (operator fork F7 = a)

- **Decision**: the six 030 intent names are spelled as string literals in exactly three places, each checked against
  030:
  1. the element's dispatch sites, `new CustomEvent('<name>', …)`, which `scripts/check-manifest.mjs` requires to be
     literals. A Node logic test reads the element's events from `custom-elements.json` and asserts they equal 030's
     intent-name constants for the five fired intents;
  2. the `INTENT_TABLE` keys in `src/intents/table.ts` (required by `coverage.ts`), checked with `satisfies` against
     030's intent-name type (a type-only import, allowed by layering);
  3. the generated `src/generated/elements.d.ts`.
- **Manifest gate**: `scripts/check-manifest.mjs` fails any element event not starting with `sk-`. It is changed to
  accept the `studio-` prefix beside `sk-` (constitution VI) and keeps the literal-name dispatch rule. A new
  `scripts/check-manifest.test.mjs`, added to the root `test:scripts`, plants an element event `studio-x` (passes), an
  event `other-x` (fails) and a non-literal dispatch name (fails).
- **Test seam for the gate** (analysis U3): `scripts/check-manifest.mjs` exports nothing and runs the whole gate at
  import time (it regenerates the manifest, scans every source file under a fixed repository root into module-level
  state and calls `process.exit`), so a test cannot import it, and a test importing a named export it lacks fails to
  link (a `syntax` result for `story-test.sh`, an unusable red run and a base run FR-018 does not accept). The rules
  therefore move to a new module, `scripts/manifest-rules.mjs`, created in the phase 4 scaffold (T053): it exports
  `eventPrefixProblem(elementName, eventName)` and `scanDispatches(file, sourceText)` as pure functions with no
  top-level side effects, extracted with today's behaviour (`sk-` only), and `check-manifest.mjs` calls them, so the
  scaffold passes `manifest:check`. The test imports the module by the relative specifier `./manifest-rules.mjs` and
  plants its cases as in-memory names and source text, never as files in `packages/`. On the scaffold the `studio-x`
  case fails on its assertion (exit 1, usable red); on the phase base the missing relative module is module-not-found
  alone, which FR-018 accepts. The green change (T044) is in `eventPrefixProblem`.
  - *Alternatives rejected*: adding exports to `check-manifest.mjs` (importing it still runs the gate and exits, and
    a missing export at base is a link error, not module-not-found); adding the seam in green (the red run would be
    `syntax`); planting files in the real `packages/` tree (mutates the repository during a test).
- **Data-driven gate**: T001 (phase 1 entry check) checks 030's landed `eslint.data-driven.config.mjs`. If any settings selector
  flags these three files, the phase adds a narrow allow-list entry for exactly the element file and `table.ts` and
  records it; otherwise nothing changes. Every other settings literal in the shell comes from 030's constants.
- **No setup-guidance entry** (squad PLAN-CORRECTNESS-1-012): the element never fires `studio-open-setup-guidance`
  and its manifest does not declare it, so the intent table has no entry for it; FR-039's "no behaviour" holds
  structurally. The manifest test above asserts the absence.

## R13. Pre-existing tests amended (FR-004, SC-003 as amended)

Each amendment is one of FR-004's three kinds (Kind column): (1) extends a pinned set with this mission's settings
members, (2) adds the trailing optional `projectId` to the pinned `setClient` signature (existing parameters, order
and meaning unchanged), (3) allows one named edge in a guard that keeps forbidding every other edge. This mission
uses kinds (1) and (2) only: 030's `test/logic/settings-surface.test.ts` matches by text, not by module edge, and the
design keeps it green (R1, R2), so it gets no amendment. Every other assertion of the file stays as it is. Phase 1 makes them in its red
commit and lists them, with their kind, in its review evidence:

| File | Assertion | Amendment | Kind | Why |
|---|---|---|---|---|
| `test/logic/routes.test.ts` | "covers every screen": `Object.keys(LAYOUT).sort()` equals the seven screens | equals the seven screens plus `settings` (the `ROWS` set and its count stay; settings round trips live in the new `settings-routes.test.ts`) | 1 | Settings is one more destination (FR-004) |
| `test/logic/routes.test.ts` | "assigns the layout of each screen" | the literal gains `settings: 'settings'` | 1 | the new layout |
| `test/shell/entry.test.ts` | `Destination['screen']` union | gains `'settings'` | 1 | FR-004 |
| `test/shell/entry.test.ts` | `MountedShell` literal: `setClient(client, route?)` | `setClient(client, route?, projectId?)` | 2 | project identity (R4) |
| `test/shell/entry.test.ts` | `keyof ShellOptions` is seven keys | nine keys: plus `settings` and `projectId` | 1 | new options (`contracts/shell-options.md`) |
| `test/shell/entry.test.ts` | `ShellOptions` equals `Omit<ShellControllerOptions, 'afterRender'>`, both ways | `Omit<ShellControllerOptions, 'afterRender' \| 'settingsPort'>`, both ways | 1 (the excluded set) | `settingsPort` is controller-only, like `afterRender` |
| 030 `test/logic/settings-surface.test.ts` | "SC-003 (mount half)": no `Shell.svelte`, `src/ui/**` or `src/controller/**` file contains a scanned text | no amendment: the landed guard matches by text and the design keeps it green (`src/controller/**` and `src/ui/**` use the mission-ui root for vocabulary types, never the deep contract path) | — | R1, R2 |

## R14. Stories, their catalogue and the baselines this mission invalidates

- **Story ids and titles**: every FR-027 state has an id `SET-S-nn` (`contracts/external-tools-screen.md` § Stories,
  `contracts/shell-options.md` § Shell stories). Each story is tagged with its id. Two titles, each with at least four
  stories (the visual harness throws below `MIN_STORIES_PER_COMPONENT`): `External tools screen` (mission-ui) and
  `Shell/Settings` (mission-shell).
- **Framing**: the element's stories render inside `shellFrame` (`packages/mission-ui/src/story-support/shell-frame.ts`),
  which gains the `settings` layout (phase 2), with `vw-1280`, `vw-900` or `vw-390` tags where a width is named, so
  the harness's tier assertion holds.
- **Themes**: the preview forces `data-theme="dark"`; light stories use a story-level decorator that sets
  `data-theme="light"` after the global one. The "theme toolbar" does not exist and is not relied on.
- **Catalogue test**: `scripts/settings-story-catalogue.test.mjs` (pattern of the ops, wp, drift and artifact
  catalogues), in the root `test:scripts`, asserts that each id is tagged on exactly one story and the exact count per
  title. Created in phase 2 for `Shell/Settings`, extended in phase 4 for `External tools screen`.
- **Baselines knowingly invalidated** (constitution IV): the Settings action changes the top bar of every shell story,
  so the 11 committed `shell-*` baselines in `apps/storybook/tests/visual/__snapshots__/` (`shell-layouts--*` ×6,
  `shell-connection-banners--*` ×5) will differ when the `visual` gate returns. The 43 `mission-shell--*` baselines
  render `sk-mission-shell` stories that use none of the changed parts and are expected unchanged; any that changes is
  listed. Phase 2's commit message and evidence carry this list so the update on gate reactivation is deliberate.
