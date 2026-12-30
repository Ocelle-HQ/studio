# Research: Settings navigation and the External tools screen

Inputs: the approved spec (gate `9ceac516`), spec check 3 (`reviews/spec/check-3.md`) with the operator's answer
SPEC-3-01 = (b), and mission 030's design at `0fc34d08` (plan approved, OQ-1 = yes), read with `git show` only. File
references are to `main` at `d4d06504` unless they name 030.

## R1. What 030 delivers that this mission calls

- **Decision**: consume exactly these 030 exports, and nothing else:
  - from `@moes-media/mission-shell/shell` (030 `src/settings/host-settings.ts`, `src/core/late-results.ts`):
    `safeCapabilities`, `safeReadToolInventory`, `safeReadPreferences`, `safeTestTool`, `safeBrowseExecutable`,
    `safeApplyPreferencesPatch`, `safeRescanTools`, `createLateResults`, and the types `SettingsResult`,
    `RequestEnvelope`, `PatchDetail`, `TestToolRequest`, `BrowseRequest`, `CapabilitySet`, `LateResults`;
  - from `@moes-media/mission-ui` (030 `src/contract/settings/`): the vocabulary types, the literal constants
    (capability names, tool ids, intent names, failure codes), `decodeIntentPayload`, `viewingImpact`,
    `inventoryTotals`, `offerAction`, `offeredActions`, `isAbsoluteLocation`;
  - from `@moes-media/mission-shell/testing`: `settingsFixtures` and `createSettingsFixtureHost`.
- **Rationale**: 030's "Consumer surface for mission 029" and its plan D12 name these as the public surface; FR-030
  forbids anything more.
- **Alternatives**: calling the new `ShellHost` members directly (rejected: 030 makes the guarded entry points the only
  callers, and its `settings-surface.test.ts` asserts it).
- **Known 030 gaps to recheck when 030 lands** (recorded, not assumed): the place of the OQ-1 check in
  `safeApplyPreferencesPatch`'s check order; how `accept` tells project-bound from project-independent subjects
  (presumably the binding passed to `issue`); the `options` of `createSettingsFixtureHost`. Task T001 of every phase
  that uses them reads the landed code first; a difference that would need a contract addition stops the phase and
  returns to triage (FR-030).

## R2. Where the settings logic lives (shell layering)

- **Decision**: a new pure TypeScript **settings session** in `packages/mission-shell/src/settings/`
  (`session.ts`, `sections.ts`, `subjects.ts`, `external-tools.ts`) owns everything that needs settings literals or
  030 runtime functions: the section offer, the known tool ids, capability resolution, the late-result helper, the
  External tools reads and the intent-to-entry-point mapping. The controller (`src/controller/`) talks to it only
  through a structural interface `SettingsPort` declared in `src/controller/settings-port.ts` (types only), injected
  through `ShellControllerOptions.settings`. `src/ui/mount.ts` and `MissionShell.svelte` create the session and pass it
  in.
- **Rationale**: the layering block of `eslint.config.mjs` (lines 476-500) forbids runtime imports of
  `@moes-media/mission-ui` in `src/{core,controller,intents}`, and `lint:data-driven` forbids spelling settings
  literals outside mission-ui's `contract/settings/`. `src/settings/` is outside the layering block (030 already puts
  `host-settings.ts` there with runtime imports). Injection mirrors `scheduler` and `clock`, so the controller stays
  testable in Node with a fake port.
- **Alternatives**: (a) import settings constants into `core/routes.ts` (rejected: breaks layering); (b) put the
  External tools state in the Svelte view (rejected: untestable in the CI-gated Node project, see R9).
- **030 guard**: 030's `test/logic/settings-surface.test.ts` asserts that `Shell.svelte`, `src/ui/**` and
  `src/controller/**` never reference a settings entry point. This design keeps that true: only `src/settings/**`
  calls `safe*`; `src/ui/mount.ts` imports the session factory, not an entry point. If the landed guard matches
  by module rather than name, the phase amends the guard to allow exactly `src/ui/mount.ts` → `src/settings/session`
  and records why (a test amendment, not a contract change).

## R3. Route grammar

- **Decision**: one new destination `{ screen: 'settings'; section: SettingsSection; tool?: string }` in
  `core/routes.ts`, with `SettingsSection` = `general | appearance | tools | diagnostics | project | dashboard-layout`
  and layout `settings`. Canonical routes: `/settings/general`, `/settings/appearance`, `/settings/tools`,
  `/settings/tools/<tool>`, `/settings/diagnostics`, `/settings/diagnostics/<tool>`, `/settings/project`,
  `/settings/dashboard-layout`. `/settings` alone is not canonical: it resolves to the landing section with one
  replace (FR-002). The tool segment is checked syntactically in `core` (`^[a-z][a-z0-9-]{0,63}$`) and for membership
  by the controller through `SettingsPort.isKnownTool` (FR-003: an unknown id → the section without a tool, one
  replace).
- **Rationale**: section slugs are this mission's own vocabulary, not 030 literals, so they may live in core; tool ids
  are 030 literals and are checked through the port. The two-step check keeps `parseRoute` total and pure.
- **Alternatives**: `/settings?section=` (rejected: the grammar has no query part today); tool ids as a route-level
  enum in core (rejected: data-driven lint).

## R4. Waiting for capabilities and the project state (FR-033)

- **Decision**: the controller keeps a **pending settings route** while `SettingsPort.offer()` is not yet resolved
  (the first `safeCapabilities` call has not settled) or, for a project section, while the client state is unknown.
  It shows the `settings` layout in view state `loading`, mounts no Settings action, sends no notification, and on
  resolution runs the ordinary resolution once (no notification when canonical, one replace when it falls back,
  FR-002). Routes outside Settings never wait.
- **Rationale**: 030's capabilities member may be async; a startup deep link would otherwise fall back before the
  answer (SPEC-1-07). 030 defines no timeout and the spec adds none.
- **Capabilities are resolved once per mount** (they describe the host, not the project). `setClient` does not
  re-resolve them.

## R5. Return point and focus restore (FR-005, FR-031, FR-032)

- **Decision**: split by layer. The controller keeps the return **destination** and a monotonically increasing
  `returnToken` in the snapshot; it decides where close and Back go. The view keeps the **focus target**:
  `src/ui/focus-return.ts` records the deep active element (walking `shadowRoot.activeElement`) synchronously in the
  snapshot subscriber when the token changes, before Svelte flushes the DOM; after `tick()` on arriving at the return
  destination it focuses that element if it is still connected and focusable, otherwise calls the frame's
  `focusContent()` (the `[data-focus-target]` main region, `sk-mission-shell.ts:533`).
- **Rationale**: the controller has no DOM; the shell does no focus management today (survey: none in
  `mission-shell/src`). `controller.subscribe` callbacks run synchronously on emit, so the old focus is still in place
  when the token changes.
- **Alternatives**: keep the element in the controller (rejected: DOM in a pure module).

## R6. The settings frame inside today's `sk-mission-shell`

- **Decision**: add one layout value `settings` to `sk-mission-shell` (additive, FR-012). In that layout the frame draws
  no nav items, no rail and no project or mission head of its own. It renders the `sidebar-section` slot as the
  sidebar's content at the expanded tier, in the flyout at the collapsed tier and in the drawer at the mobile tier,
  with the sidebar label "Settings sidebar". At the collapsed tier the icon column holds only the flyout toggle. The
  shell composes the sidebar itself in `src/ui/SettingsSidebar.svelte` from `ocelle-nav-item` (one per offered
  section, `current="page"` on the current one), two group headings and a final "Back to missions" / "Back to
  projects" `ocelle-nav-item`, and slots it into `sidebar-section`. The top-bar Settings action is an `ocelle-button`
  with `aria-pressed`, in the existing `top-bar-actions` slot.
- **Rationale**: `ShellNavItem` has no groups (`shell-types.ts:27`) and the frame renders it with `sk-shell-nav-item`,
  not Ocelle; the triage asked for an Ocelle-built sidebar in today's sidebar region (Q2 = c). `ocelle-nav-item` is a
  link (`href`, `label`, `current`, `compact`; no events), so the Svelte component intercepts its activation and calls
  the controller, emitting no `studio-` event (FR-034). `ocelle-button` supports `aria-pressed` (vendored manifest).
- **Alternatives**: (a) reuse the `project` layout with no nav items (rejected: wrong sidebar label "Project sidebar",
  project head and footer shown); (b) extend `ShellNavItem` with groups (rejected: still renders non-Ocelle items and
  widens a mission-ui type #14 will replace).
- **Consequence**: `packages/mission-shell` gains a workspace dependency on `@ocelle/elements` (registration of the
  three element modules it renders). Recorded in the package manifest; `pnpm vendor:check` unaffected.

## R7. The External tools screen element

- **Decision**: one Lit element `studio-external-tools-screen` in
  `packages/mission-ui/src/elements/studio-external-tools-screen/`, built from `ocelle-disclosure` (rows),
  `ocelle-status-indicator` and `ocelle-pill-tag` (status, with text), `ocelle-facts`/`ocelle-fact` (role, version,
  source, location, viewing impact), `ocelle-segmented-choice` (Automatic/Custom), `ocelle-form-input` (draft),
  `ocelle-button` (Browse, Test connection, Apply, Reset to automatic, Rescan), `ocelle-notice` (failures, scope
  statement), `ocelle-metric` (totals), `ocelle-empty-state` (never scanned, read failed), `ocelle-link`
  (Diagnostics). It takes all data as properties (contract `contracts/external-tools-screen.md`) and emits only the
  030 intents. Expansion state, the mode choice and the draft text are internal UI state of the element (like an
  input's value): the element seeds a row's mode from the saved value it is given (FR-018) and reports the draft only
  inside the intents it emits. **No new event** is added (FR-030).
- **Rationale**: constitution I and V; every primitive exists in the vendored Ocelle build (checked against
  `vendor/ocelle/elements/custom-elements.json`). Keeping the draft inside the element until an intent avoids a new
  "draft changed" event, which FR-030 would forbid.
- **Consequence for FR-037/FR-018** (Apply gate): only the element knows the current draft, so the element applies
  FR-037 (a test result is shown as the draft's result only when its candidate equals the current draft) and the
  edit rule of FR-018 (any edit drops the draft's tested state, even back to an earlier value). The shell cannot see
  edits without a new event, so its defence (FR-018's last sentence, FR-024) is the check it can make: it sends a
  device patch for an Apply intent only when the intent's location equals the candidate of the row's latest accepted
  test, that test answered `available`, no newer test of that tool was issued since, and no device patch is pending.
  Recorded as spec delta 3 in R11.

## R8. Stale results and pending state (FR-020, FR-021, FR-036, FR-037, FR-040)

- **Decision**: subjects are encoded as `<intent-or-capability>:<target>` in `src/settings/subjects.ts` from 030
  constants: `settings.read`, `tools.observe` (inventory read), `studio-tools-rescan`, `studio-settings-patch:device`,
  `studio-tool-test:<tool>`, `studio-tool-browse:<tool>`. Every accepted result additionally passes the mission's own
  checks: inventory answers carry the issue order of their request and only the newest issued inventory (read or
  rescan) is shown (FR-036); a test result is applied only when its candidate equals the row's current draft
  (FR-037); a browse result is applied only when the row is still in Custom mode and its draft has not been edited
  since the browse was issued (spec check 3 note SPEC-3-04; otherwise ignored and not announced). One device patch
  at a time across rows (FR-040).
- **Rationale**: the helper alone accepts the latest request for a subject; the inventory has two subjects and the
  test check is about the draft, not the request.

## R9. Where each check runs (CI is lean; dormant gates)

- **Decision**:
  - Node logic tests (`pnpm --filter @moes-media/mission-shell test:logic`, CI-gated "Gate: mission-shell"): routes,
    controller settings navigation, the section offer, the settings session (reads, intents, refusals, stale results,
    pending, announcements as data), the intent table. This carries most of the behaviour and all of SC-001, SC-002
    (destination and notification part), SC-004 (shell refusal part), SC-005, SC-006, SC-008 and SC-009.
  - Browser tests (mission-shell `unit` project and mission-ui `unit` project, Playwright Chromium): focus restore,
    keyboard, accessible names, the element's events and payloads, tab-order checks for the dashboard (SC-004 element
    part), sidebar tiers (SC-007 interaction part). Both projects are dormant in CI (`gates/dormant.json`
    `unit-tests`). The phases run the focused files locally on the phase commit and record the output as evidence
    (constitution VIII). The new test files import only the new element, Lit and `@ocelle/elements`, never
    `@spec-kitty/*`, so they can run while the gate is dormant; if a file cannot run, the phase reports it "not run"
    with the reason.
  - Stories (`apps/storybook`) and visual baselines: the `storybook-build` and `visual` gates are dormant. Stories are
    written (FR-027); SC-007's layout part (one sidebar, no horizontal scroll) is asserted by browser tests on the
    mounted shell at 1280, 900 and 390 CSS pixels, not by baselines; visual baselines are reported "not run" until the
    `visual` gate returns.
- **Rationale**: "Keep CI lean" — no new CI job. Constitution VIII: a check that did not run is reported, never passed.
- **Alternatives**: a new CI job for the new browser files (rejected for this mission; offered as an operator fork if
  the squad finds the local evidence insufficient).

## R10. Fixture host and controllable answers (FR-026)

- **Decision**: stories and tests use 030's `createSettingsFixtureHost`. For held, rejected and out-of-order answers
  the mission adds `createControllableSettingsHost(base)` to `@moes-media/mission-shell/testing`
  (`src/client/settings-controllable.ts`): it wraps any `ShellHost` and lets a test hold each settings member's answer
  and release, reject or reorder it. The lint boundary list gains `**/settings-controllable`.
- **Rationale**: 030 does not spell out deferral options; the existing `test/support` deferred client pattern does the
  same for mission reads. Exporting it from `./testing` lets stories show the loading and testing states.

## R11. Spec deltas the plan squad applies (operator-decided inputs)

The approved spec predates two inputs; round 1's fix step applies them to `spec.md`:

1. **SPEC-3-01 = (b)** (operator): the screen emits the draft as is; the shell decodes the `studio-tool-test` detail
   with `decodeIntentPayload` before any host call; a candidate location that fails 030's absolute-location rule
   decodes as `invalid-value`, so the shell sends no request and the row shows `invalid-value (test)`: "The location
   is not an absolute location." Changes: the relative-draft edge case, FR-020 (decode first), FR-038 (a row for
   `invalid-value (test)`), SC-009 (a case for it). The same decode-first rule applies to every intent detail
   (`studio-tool-browse`, `studio-settings-patch`, `studio-tools-rescan`, `studio-open-diagnostics`): a detail that
   does not decode is refused with no host request and nothing shown, except the test case above.
2. **Notes SPEC-3-02 to 3-05** (plan decisions, recorded in the spec's Assumptions):
   - 3-02: the OQ-1 rule comes from 030's `approvals.md` at `0fc34d08`; SC-009's "write without `tools.edit-path`"
     set is built in the test through `createSettingsFixtureHost`'s capability option, not a 030 fixture.
   - 3-03: Test connection in Automatic mode sends `{ kind: "automatic" }`; its result shows in the row's test area
     ("Automatic resolution: <status>") and never affects Apply (Apply is Custom only).
   - 3-04: a browse answer is applied only when the row is still in Custom mode with an unedited draft; otherwise it
     is ignored and not announced (R8).
   - 3-05: results that arrive after the visit ended are accepted by the helper (which settles them) but neither
     shown nor announced; a device patch still pending on re-entry keeps Apply and Reset unavailable until it settles
     (pending patch state lives in the session, not the visit); re-entry reads the inventory and snapshot again.
3. **FR-018's shell check** (plan finding, R7): the shell's own Apply check is stated as "the intent's location equals
   the candidate of the row's latest accepted `available` test, with no newer test of that tool issued and no device
   patch pending"; the "any edit" rule is the element's (it alone sees edits), asserted by element tests.
