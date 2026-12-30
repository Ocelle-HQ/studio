# Tasks: Settings shell and External tools screen

**Input**: [spec.md](spec.md), [plan.md](plan.md) (approved, gate 8c727d1a), [research.md](research.md),
[data-model.md](data-model.md), [contracts/settings-routes.md](contracts/settings-routes.md),
[contracts/external-tools-screen.md](contracts/external-tools-screen.md),
[contracts/shell-options.md](contracts/shell-options.md), [quickstart.md](quickstart.md)

**Tests**: required (constitution VIII; class `feature`, areas svelte, lit, a11y, visual). Every phase is test-first:
a tests-only red commit of the CI-gated Node logic tests named in plan.md "Phases" (proven by `red.sh`), then green.
Red evidence is only `pnpm --filter @moes-media/mission-shell test:logic` (research R9). Supplementary browser tests
(dormant `unit` projects) are run focused and recorded, never counted as red evidence. Frame-level checks, story
review and visual baselines are reported "not run" with their reason, never as passes (forks F5 = a, F6 = a, F9 = a).

**Organization**: the four phases of plan.md, in plan order (1 → 2 → 3 → 4); each phase is one implement → review
unit routed to `implementer-ivan` (no landed specialist owns `packages/mission-*`). One prerequisite (T000, not a
review phase) comes first: the merge of `main` after mission 030 lands. There is no separate setup, foundational or
polish phase: the packages, gates and test projects exist, and the cross-cutting checks (gates, SC-008 diff,
hygiene, evidence) are tasks inside each phase.

## Format: `[ID] [P?] [Story] Description`. Each task gives its prerequisites and the exact paths it touches.

- **[P]**: can run in parallel with the other [P] tasks of the same block (different files, no open prerequisite).
- **[USn]**: the user story of spec.md the task serves (US1 enter and return, US2 settings routes, US3 see tools,
  US4 custom path, US5 dashboard read-only, US6 sidebar at every width). Paths are relative to the repository root;
  `mission-shell/` means `packages/mission-shell/`, `mission-ui/` means `packages/mission-ui/` only in prose, every
  backticked path is written in full.
- Phase evidence that is not a script anchor (gate output, supplementary browser runs, "not run" list, SC-008 diff,
  amendment list) is written, redacted (`tooling/speckit/bin/redact-sandbox-paths.sh`), to
  `specs/029-shell-settings-tools/reviews/phase-<N>/evidence.md`.
- A red commit that `red.sh` does not record (`"recorded":false`) is not red: strengthen the tests, amend and rerun;
  if the tooling itself is at fault, stop and ask the operator.
- **"Not run" reason** (quickstart): "`sk-mission-shell` imports the absent `@spec-kitty/elements`; `unit-tests`
  gate dormant; on #14's re-run list". Story review and visual baselines: "`storybook-build` and `visual` dormant;
  `pnpm storybook` cannot start".
- **030 surface** is consumed unchanged (FR-030): any needed addition to 030's contract stops the phase and returns
  to triage. Node code imports 030's mission-ui vocabulary only through the deep path
  `@moes-media/mission-ui/src/contract/settings/index` (research R1); runtime mission-ui imports stay out of
  `src/core`, `src/controller` and `src/intents` (layering lint).
- Issue references in code and test comments are written `Studio #N`. Run `node scripts/check-hygiene.mjs` before
  each commit that touches docs.

## Prerequisite: mission 030 on main

Not a review phase. Implementation does not start until this is done (plan.md "Phases", entry condition).

- [ ] T000 Run by the lane orchestrator itself, outside any delegated step, only after the operator (through the
  orchestrator) confirms that mission 030 (#73, triage 030) has landed on `main`: `git fetch origin main`, then
  `git merge --no-ff origin/main` into `claude/029-shell-settings-tools` (merge, never rebase; no implementer agent
  ever merges). Then `pnpm install` and the CI-gated checks of quickstart must pass on the merge commit before
  phase 1's base is taken.
  Prerequisites: tasks gate approved; 030 merged to `main`; orchestrator confirmation.
  Modifies: the merge commit only.

## Phase 1: Settings routes and navigation

**Goal**: Settings is a typed destination of the existing router with parse and format, canonical markers, deep
links and unknown-route fallback; the controller enters, closes and returns with destination and token, emits one
`routeChanged` per change, offers sections by capability through a type-only `SettingsPort`, waits once for
capabilities, and renders a placeholder for every section (US1, US2; FR-001–FR-008, FR-011, FR-012 layout value,
FR-031 and FR-032 controller parts, FR-033; SC-001, SC-002 destination and notifications, SC-003).

**Independent test**: `pnpm --filter @moes-media/mission-shell test:logic` passes with the five new files; the R13
amendments are the only changes to pre-existing tests; `pnpm --filter @moes-media/mission-shell typecheck` passes.

**Test-first**: yes. Red evidence: the five new `test/logic/` files fail for missing modules and behaviour.

**Touches**: `packages/mission-shell/src/core/routes.ts`, `packages/mission-shell/src/controller/settings-port.ts`,
`packages/mission-shell/src/controller/shell-controller.ts`, `packages/mission-shell/src/controller/snapshot.ts`,
`packages/mission-shell/src/settings/sections.ts`, `packages/mission-shell/src/settings/session.ts`,
`packages/mission-shell/src/client/settings-controllable.ts`, `packages/mission-shell/src/testing.ts`,
`packages/mission-shell/src/ui/options.ts`, `packages/mission-shell/src/ui/mount.ts`,
`packages/mission-shell/src/ui/MissionShell.svelte`, `packages/mission-shell/src/ui/SettingsPlaceholder.svelte`,
`packages/mission-shell/src/ui/navigation.ts`, `packages/mission-shell/src/generated/elements.d.ts`,
`packages/mission-shell/test/logic/routes.test.ts`, `packages/mission-shell/test/shell/entry.test.ts`,
`packages/mission-shell/test/logic/settings-surface.test.ts` (only if R13's module-match case applies),
`packages/mission-ui/src/shell-types.ts`, `packages/mission-ui/src/elements/sk-mission-shell/sk-mission-shell.ts`,
`packages/mission-ui/custom-elements.json`, `packages/mission-ui/CHANGELOG.md`, `eslint.config.mjs`.

### Entry check for Phase 1

- [ ] T001 Record the landed 030 commit and diff it against research R1. Run
  `.specify/extensions/story/scripts/base.sh 1` first. Then: `git log --format='%H %s' -1` on 030's squash commit on
  `main`; read the landed `packages/mission-shell/src/settings/host-settings.ts`,
  `packages/mission-shell/src/core/late-results.ts`, `packages/mission-ui/src/contract/settings/index.ts`, 030's
  fixture exports from `packages/mission-shell/src/testing.ts`, its `test/logic/settings-surface.test.ts` guard form
  and `eslint.data-driven.config.mjs`; compare each against research R1 (entry points, capability names, intent
  names, fixture-host options, OQ-1 check order, guard form, data-driven selectors) and against R12 and R13. Write
  the commit sha and one line per R1 item (`same` or the difference and its consequence) to the phase evidence. A
  difference that needs a 030 contract addition stops the phase (FR-030; plan Risks).
  Prerequisites: T000.
  Adds: `specs/029-shell-settings-tools/reviews/phase-1/base.sha` (by `base.sh`),
  `specs/029-shell-settings-tools/reviews/phase-1/evidence.md`.

### Tests (red) for Phase 1

- [ ] T002 [P] [US2] Create `packages/mission-shell/test/logic/settings-routes.test.ts`: the settings grammar of
  `contracts/settings-routes.md` (every section, `settings/tools/<tool>`, `settings/diagnostics[/<tool>]`), the
  `settings` marker results for non-canonical forms, a syntactically invalid tool segment resolving like an unknown
  id, parse → format round trips, and the malformed-route corpus falling back (`data-model.md` `Destination`).
  Prerequisites: T001.
  Adds: `packages/mission-shell/test/logic/settings-routes.test.ts`.
- [ ] T003 [P] [US1] [US2] Create `packages/mission-shell/test/logic/settings-navigation.test.ts` with a fake
  `SettingsPort`: enter Settings from each destination, close back to the return destination, Back and Forward,
  `returnPoint` set on arrival from outside and cleared on arriving elsewhere, close to the project picker when no
  project is open (`closeLabel` `projects`), one `routeChanged` per change and none on replace, the synchronous
  callback order, the null-client exemption for settings destinations, project sections without a project falling
  back, the pending route while capabilities are unresolved (one resolution, `loading` layout, no notification)
  (`data-model.md` controller settings state `returnPoint`, `closeLabel`, `closeRoute`, `pendingRoute`,
  `actionPressed`; FR-033).
  Prerequisites: T001.
  Adds: `packages/mission-shell/test/logic/settings-navigation.test.ts`.
- [ ] T004 [P] [US2] Create `packages/mission-shell/test/logic/settings-offer.test.ts`: the section-to-capability
  table (`data-model.md` section-to-capability table), the `settings.inDevelopment` switch, `actionMounted` false
  for an empty or pending offer, the offer recomputed on `setClient` (FR-008), no port → empty offer and fallback.
  Prerequisites: T001.
  Adds: `packages/mission-shell/test/logic/settings-offer.test.ts`.
- [ ] T005 [P] [US2] Create `packages/mission-shell/test/logic/settings-composition.test.ts`: the real
  `createSettingsSession` with `createShellController` on 030's `createSettingsFixtureHost` and on
  `createControllableSettingsHost`: capabilities absent, throwing or malformed → empty offer (US2 AS5); held then
  granted, held then empty (US2 AS7); the offer changing on `setClient` (FR-008).
  Prerequisites: T001.
  Adds: `packages/mission-shell/test/logic/settings-composition.test.ts`.
- [ ] T006 [P] [US2] Create `packages/mission-shell/test/logic/settings-module-graph.test.ts`: walk the runtime
  import graph from `src/settings/session.ts` (skip `import type`), assert it reaches mission-ui only through the
  deep contract path and no `src/ui/**` module; planted type-only and runtime edges as controls (research R1, R2).
  Prerequisites: T001.
  Adds: `packages/mission-shell/test/logic/settings-module-graph.test.ts`.
- [ ] T007 [US1] [US2] Make the research R13 amendments, and only those, each of FR-004's three kinds:
  `packages/mission-shell/test/logic/routes.test.ts` (layout keys gain `settings`; the layout literal gains
  `settings: 'settings'`); `packages/mission-shell/test/shell/entry.test.ts` (`Destination['screen']` gains
  `'settings'`; `setClient(client, route?, projectId?)`; `keyof ShellOptions` nine keys; the mutual equality with
  `Omit<ShellControllerOptions, 'afterRender' | 'settingsPort'>`); 030's
  `packages/mission-shell/test/logic/settings-surface.test.ts` only if it matches by module (allow exactly
  `src/ui/MissionShell.svelte` → `src/settings/session`). List each amendment with its kind in the phase evidence.
  Prerequisites: T001.
  Modifies: `packages/mission-shell/test/logic/routes.test.ts`, `packages/mission-shell/test/shell/entry.test.ts`,
  `packages/mission-shell/test/logic/settings-surface.test.ts` (conditional).
- [ ] T008 Commit T002–T007 alone, signed off: `test(029-shell-settings-tools): phase 1 red — settings routes and
  navigation`. Run `.specify/extensions/story/scripts/red.sh 1 phase`; check `"red":true` and `"recorded":true` and
  that `red-phase.log` shows the five new files failing for missing behaviour, not typos.
  Prerequisites: T002–T007.
  Adds: `specs/029-shell-settings-tools/reviews/phase-1/red-commits`, `red-phase.log` (by `red.sh`).

### Implementation for Phase 1

- [ ] T009 [US2] Add the `settings` destination to `packages/mission-shell/src/core/routes.ts`: the member, its
  sections and optional tool, `LAYOUT.settings`, parse and format per `contracts/settings-routes.md`, the `settings`
  marker results (`data-model.md` `Destination`). Widen `Screen` and `Layout` in
  `packages/mission-ui/src/shell-types.ts` and accept layout `settings` in
  `packages/mission-ui/src/elements/sk-mission-shell/sk-mission-shell.ts` (additive, no landmark of its own);
  regenerate `packages/mission-ui/custom-elements.json` and `packages/mission-shell/src/generated/elements.d.ts`;
  create `packages/mission-ui/CHANGELOG.md` with the entry.
  Prerequisites: T008.
  Modifies: `packages/mission-shell/src/core/routes.ts`, `packages/mission-ui/src/shell-types.ts`,
  `packages/mission-ui/src/elements/sk-mission-shell/sk-mission-shell.ts`, `packages/mission-ui/custom-elements.json`,
  `packages/mission-shell/src/generated/elements.d.ts`. Adds: `packages/mission-ui/CHANGELOG.md`.
- [ ] T010 [US2] Create `packages/mission-shell/src/controller/settings-port.ts` (types only; phase 1 members
  `isKnownTool`, `offer`, `onOfferChange`, `subscribe`, `destroy`; `data-model.md` `SettingsPort`) and
  `packages/mission-shell/src/settings/sections.ts` (the section-to-capability table, from 030's constants).
  Prerequisites: T009.
  Adds: `packages/mission-shell/src/controller/settings-port.ts`, `packages/mission-shell/src/settings/sections.ts`.
- [ ] T011 [US1] [US2] Extend `packages/mission-shell/src/controller/shell-controller.ts` and
  `packages/mission-shell/src/controller/snapshot.ts`: the controller-only `settingsPort` option, the
  `settings.inDevelopment` and `projectId` options, `setClient(client, route?, projectId?)`, settings navigation
  (enter, close target, return point, Back and Forward through the existing `navigate`/`setRoute`/`routeChanged`),
  the capability wait (FR-033), the null-client exemption, and `ShellSnapshot.settings` (`data-model.md` controller
  settings state `actionMounted`, `actionPressed`, `offer`, `pendingRoute`, `returnPoint`, `closeLabel`,
  `closeRoute`, `projectName`; controller options `settings`, `projectId`, `settingsPort`).
  Prerequisites: T010.
  Modifies: `packages/mission-shell/src/controller/shell-controller.ts`,
  `packages/mission-shell/src/controller/snapshot.ts`.
- [ ] T012 [US2] Create `packages/mission-shell/src/settings/session.ts` (`createSettingsSession`, offer part:
  capabilities read once through 030's `safeCapabilities`, `isKnownTool`, `offer`, `onOfferChange`) and
  `packages/mission-shell/src/client/settings-controllable.ts` (`createControllableSettingsHost`: held, granted,
  empty, throwing, malformed answers; research R10); export it from `packages/mission-shell/src/testing.ts`.
  Prerequisites: T010.
  Adds: `packages/mission-shell/src/settings/session.ts`, `packages/mission-shell/src/client/settings-controllable.ts`.
  Modifies: `packages/mission-shell/src/testing.ts`.
- [ ] T013 [US1] [US2] Wire the shell: `ShellOptions` gains `settings` and `projectId` in
  `packages/mission-shell/src/ui/options.ts` (`contracts/shell-options.md`); `setClient` forwards `projectId` in
  `packages/mission-shell/src/ui/mount.ts`; `packages/mission-shell/src/ui/MissionShell.svelte` creates the session,
  passes it as `settingsPort`, destroys it on unmount, and renders the settings path with
  `packages/mission-shell/src/ui/SettingsPlaceholder.svelte` for every section; `packages/mission-shell/src/ui/navigation.ts`
  maps the `settings` screen. Add the R2 layering rule for `src/settings/**` to `eslint.config.mjs`.
  Prerequisites: T011, T012.
  Modifies: `packages/mission-shell/src/ui/options.ts`, `packages/mission-shell/src/ui/mount.ts`,
  `packages/mission-shell/src/ui/MissionShell.svelte`, `packages/mission-shell/src/ui/navigation.ts`,
  `eslint.config.mjs`. Adds: `packages/mission-shell/src/ui/SettingsPlaceholder.svelte`.
- [ ] T014 Verify and record: the quickstart CI-gated checks green on the phase head (`test:logic`, `typecheck`,
  `pnpm lint`, `pnpm lint:no-io`, `pnpm lint:data-driven`, `pnpm lint:styles`, `pnpm manifest:check`,
  `pnpm test:scripts`, `npm run hygiene`); the R13 amendment list with kinds; the SC-008 diff of quickstart § Diff
  check with the real merge-base sha (expected empty). Commit, signed off.
  Prerequisites: T013.
  Modifies: `specs/029-shell-settings-tools/reviews/phase-1/evidence.md`.

## Phase 2: Settings frame, action and sidebar

**Goal**: the Settings action (an `ocelle-button` toggle) in `top-bar-actions`, one settings sidebar
(`<nav aria-label="Settings">`, two groups under level-2 headings, `ocelle-nav-item` links, a final back link that
activates with Enter) in the `sidebar-section` slot of today's frame at every tier, a settings flyout toggle at the
collapsed tier, drawer and flyout closing on every settings navigation, and focus return to the element focused at
entry with the frame's `focusContent()` as fallback (US1 AS1/AS5/AS6, US6; FR-005 and FR-032 view focus, FR-009,
FR-010, FR-031 UI, FR-034; SC-007).

**Independent test**: the three new logic tests pass; the three supplementary shell tests pass when run focused;
the catalogue test passes in `pnpm test:scripts`.

**Test-first**: yes. Red evidence: `settings-sidebar-model`, `settings-focus-plan`, `settings-overlays` fail.

**Touches**: `packages/mission-ui/src/elements/sk-mission-shell/sk-mission-shell.ts`,
`packages/mission-ui/custom-elements.json`, `packages/mission-ui/CHANGELOG.md`,
`packages/mission-ui/src/story-support/shell-frame.ts`, `packages/mission-shell/src/generated/elements.d.ts`,
`packages/mission-shell/src/controller/shell-controller.ts`, `packages/mission-shell/src/controller/snapshot.ts`,
`packages/mission-shell/src/ui/MissionShell.svelte`, `packages/mission-shell/src/ui/SettingsAction.svelte`,
`packages/mission-shell/src/ui/SettingsSidebar.svelte`, `packages/mission-shell/src/ui/settings-navigation.ts`,
`packages/mission-shell/src/ui/focus-return.ts`, `packages/mission-shell/src/stories/settings.stories.ts`,
`packages/mission-shell/package.json`, `packages/mission-shell/test/setup/browser.ts`, `pnpm-lock.yaml`,
`scripts/settings-story-catalogue.test.mjs`, `package.json`.

### Tests (red) for Phase 2

- [ ] T015 Run `.specify/extensions/story/scripts/base.sh 2` before any change.
  Prerequisites: phase 1 complete (`units.sh --require-phase 1`).
  Adds: `specs/029-shell-settings-tools/reviews/phase-2/base.sha` (by `base.sh`).
- [ ] T016 [P] [US1] [US6] Create `packages/mission-shell/test/logic/settings-sidebar-model.test.ts` for the pure
  model of `src/ui/settings-navigation.ts`: the groups and their items per offer, the current item, the back item's
  label (`missions` or `projects`) and route (`closeRoute`), the project group named from `projectName`.
  Prerequisites: T015.
  Adds: `packages/mission-shell/test/logic/settings-sidebar-model.test.ts`.
- [ ] T017 [P] [US1] Create `packages/mission-shell/test/logic/settings-focus-plan.test.ts` for `focusPlan`
  (`data-model.md` focus return): restore the recorded element when connected and focusable, else `focusContent()`;
  nothing on settings-internal navigation.
  Prerequisites: T015.
  Adds: `packages/mission-shell/test/logic/settings-focus-plan.test.ts`.
- [ ] T018 [P] [US6] Create `packages/mission-shell/test/logic/settings-overlays.test.ts`: every settings
  navigation (enter, section change, close, Back) closes the drawer and the flyout in the controller; Escape keeps
  the existing overlay behaviour; the close target.
  Prerequisites: T015.
  Adds: `packages/mission-shell/test/logic/settings-overlays.test.ts`.
- [ ] T019 Commit T016–T018 alone, signed off: `test(029-shell-settings-tools): phase 2 red — settings frame, action
  and sidebar`. Run `.specify/extensions/story/scripts/red.sh 2 phase`; check `"red":true` and `"recorded":true`.
  Prerequisites: T016–T018.
  Adds: `specs/029-shell-settings-tools/reviews/phase-2/red-commits`, `red-phase.log` (by `red.sh`).

### Implementation for Phase 2

- [ ] T020 [US1] [US6] Create `packages/mission-shell/src/ui/settings-navigation.ts` (sidebar model) and
  `packages/mission-shell/src/ui/focus-return.ts` (`focusPlan`, record on entry, restore on leave, plain DOM and
  shadow roots); extend `packages/mission-shell/src/controller/shell-controller.ts` and
  `packages/mission-shell/src/controller/snapshot.ts` so settings navigation closes drawer and flyout.
  Prerequisites: T019.
  Adds: `packages/mission-shell/src/ui/settings-navigation.ts`, `packages/mission-shell/src/ui/focus-return.ts`.
  Modifies: `packages/mission-shell/src/controller/shell-controller.ts`,
  `packages/mission-shell/src/controller/snapshot.ts`.
- [ ] T021 [US6] In `packages/mission-ui/src/elements/sk-mission-shell/sk-mission-shell.ts`: the settings flyout
  toggle at the collapsed tier ("Settings sections", `aria-expanded`, `aria-controls`, focus return) and a public
  `focusContent()`; regenerate `packages/mission-ui/custom-elements.json` and
  `packages/mission-shell/src/generated/elements.d.ts`; add the entry to `packages/mission-ui/CHANGELOG.md`; give
  `packages/mission-ui/src/story-support/shell-frame.ts` the `settings` layout.
  Prerequisites: T019.
  Modifies: `packages/mission-ui/src/elements/sk-mission-shell/sk-mission-shell.ts`,
  `packages/mission-ui/custom-elements.json`, `packages/mission-shell/src/generated/elements.d.ts`,
  `packages/mission-ui/CHANGELOG.md`, `packages/mission-ui/src/story-support/shell-frame.ts`.
- [ ] T022 [US1] [US6] Add the Ocelle elements and tokens packages (vendored at ca11119) to
  `packages/mission-shell/package.json` and `pnpm-lock.yaml`; load the tokens in
  `packages/mission-shell/test/setup/browser.ts`. Create `packages/mission-shell/src/ui/SettingsAction.svelte`
  (`ocelle-button` toggle, accessible name "Settings", `aria-pressed` from `actionPressed`, mounted only when
  `actionMounted`) and `packages/mission-shell/src/ui/SettingsSidebar.svelte` (the landmark, two groups, items with
  `aria-current`, back link activating with Enter only, fork F4 = c); compose both in
  `packages/mission-shell/src/ui/MissionShell.svelte` in the `top-bar-actions` and `sidebar-section` slots.
  Prerequisites: T020, T021.
  Modifies: `packages/mission-shell/package.json`, `pnpm-lock.yaml`, `packages/mission-shell/test/setup/browser.ts`,
  `packages/mission-shell/src/ui/MissionShell.svelte`. Adds: `packages/mission-shell/src/ui/SettingsAction.svelte`,
  `packages/mission-shell/src/ui/SettingsSidebar.svelte`.
- [ ] T023 [P] [US1] [US6] Supplementary browser tests (not red evidence): create
  `packages/mission-shell/test/shell/settings-focus-return.test.ts` (plain DOM and shadow roots),
  `packages/mission-shell/test/shell/settings-action.test.ts` and
  `packages/mission-shell/test/shell/settings-sidebar.test.ts` (mounted alone with `@ocelle/elements` and a fake
  controller: names, landmark, groups, `aria-pressed`, `aria-current`, Enter on items, Enter and Space on the action,
  the current marker's inline-start border and a focused control's outline with tokens loaded, light and dark).
  They load no `sk-mission-shell`, no mission-ui root and no `@spec-kitty/*` module.
  Prerequisites: T022.
  Adds: the three files above.
- [ ] T024 [P] [US1] [US6] Stories SET-S-20 to SET-S-25 in `packages/mission-shell/src/stories/settings.stories.ts`
  (title `Shell/Settings`, each tagged with its id, width tags, light variants by a story-level decorator; research
  R14; `contracts/shell-options.md` § Shell stories). Create `scripts/settings-story-catalogue.test.mjs` (each id on
  exactly one story, exact count per title) and add it to `test:scripts` in `package.json`.
  Prerequisites: T022.
  Adds: `packages/mission-shell/src/stories/settings.stories.ts`, `scripts/settings-story-catalogue.test.mjs`.
  Modifies: `package.json`.
- [ ] T025 Verify and record: the quickstart CI-gated checks green; the supplementary run of quickstart's
  mission-shell `unit` command (T023 files) and its output; the "not run" list with its reason (frame tiers, one
  sidebar region and no horizontal scroll at 1280, 900 and 390 CSS pixels for SC-007; flyout toggle and drawer
  Escape for US1 AS5 and US6 AS2–AS3; focus restore through the mounted shell for US1 AS1 and AS6; the PropsHost
  Settings-action case; story review and visual baselines); the 11 `shell-*` baselines knowingly invalidated
  (research R14), also named in the commit message; the SC-008 diff with the real base sha. Send the "not run" list
  to the orchestrator for #14's re-run list (the lane cannot write to GitHub). Commit, signed off.
  Prerequisites: T023, T024.
  Modifies: `specs/029-shell-settings-tools/reviews/phase-2/evidence.md`.

## Phase 3: External tools session

**Goal**: the settings session serves the External tools section: entry and re-entry reads through 030's guarded
entry points, the view state, visit reset and project change, newest-issued inventory, decode first, refusals
without host calls, one device patch at a time, the shell's Apply check, stale and after-visit answers settled
silently, failures placed by code, and announcements as data (US2 AS3/AS8, US4 session, US5 AS2; FR-018 shell
check, FR-020–FR-024, FR-026, FR-035, FR-036, FR-038 placement, FR-040, FR-041 session; SC-004 shell, SC-005
session cases, SC-006 data, SC-009 placement).

**Independent test**: the three new logic tests and the two extended ones pass in `test:logic`.

**Test-first**: yes. Red evidence: `settings-tools-session`, `settings-tools-intents`, `settings-tools-stale` and the
new cases of `settings-composition` and `settings-module-graph` fail.

**Touches**: `packages/mission-shell/src/settings/external-tools.ts`, `packages/mission-shell/src/settings/subjects.ts`,
`packages/mission-shell/src/settings/session.ts`, `packages/mission-shell/src/controller/settings-port.ts`,
`packages/mission-shell/src/controller/shell-controller.ts`, `packages/mission-shell/src/controller/snapshot.ts`,
`packages/mission-ui/src/logic/external-tools-types.ts`, and the test files below.

### Tests (red) for Phase 3

- [ ] T026 Run `.specify/extensions/story/scripts/base.sh 3` before any change.
  Prerequisites: phase 2 complete.
  Adds: `specs/029-shell-settings-tools/reviews/phase-3/base.sha` (by `base.sh`).
- [ ] T027 [P] [US3] [US5] Create `packages/mission-shell/test/logic/settings-tools-session.test.ts`: entry and
  re-entry reads, `status` transitions, visit reset on `enterTools`, `projectChanged` clearing accepted tests,
  project-bound pending and `rescanPending`, newest-issued inventory (FR-036), `expandTool`/`expandSeq`,
  announcements capped at 16 and emptied on entry, `diagnosticsLink` (`data-model.md` `ExternalToolsView.status`,
  `.inventory`, `.saved`, `.notice`, `.expandTool`, `.expandSeq`, `.rescanPending`, `.announcements`,
  `.diagnosticsLink`; session transitions).
  Prerequisites: T026.
  Adds: `packages/mission-shell/test/logic/settings-tools-session.test.ts`.
- [ ] T028 [P] [US4] Create `packages/mission-shell/test/logic/settings-tools-intents.test.ts`: decode first with
  `decodeIntentPayload`; a relative test candidate → `invalid-value` (test) on the row with no host call; other
  undecodable details refused silently; capability and `offerAction` refusals with no host call and nothing shown
  (including OQ-1); repeats of a pending request; one device patch at a time (`patchPending`); the shell's Apply
  check against the accepted test of the exact candidate (`data-model.md` `RowState.pending`,
  `RowState.pendingCandidate`, `RowState.test`, `RowState.failure`, `RowState.applied`, `RowState.resetToAutomatic`,
  `ExternalToolsView.patchPending`; FR-020, FR-024, FR-040).
  Prerequisites: T026.
  Adds: `packages/mission-shell/test/logic/settings-tools-intents.test.ts`.
- [ ] T029 [P] [US4] Create `packages/mission-shell/test/logic/settings-tools-stale.test.ts`: late, superseded and
  after-visit answers settled silently through `createLateResults` and the subjects of `src/settings/subjects.ts`;
  the SC-005 session cases (stale A answer; test pending; test failed or not `available`; patch pending; A to B with
  a newer test issued); `browsed` sequencing (`data-model.md` `RowState.browsed`).
  Prerequisites: T026.
  Adds: `packages/mission-shell/test/logic/settings-tools-stale.test.ts`.
- [ ] T030 [US3] Extend `packages/mission-shell/test/logic/settings-composition.test.ts` (one External tools entry
  read on the fixture host; project change) and `packages/mission-shell/test/logic/settings-module-graph.test.ts`
  (the new modules; `src/logic/external-tools-types.ts` reached type-only by its deep path).
  Prerequisites: T026.
  Modifies: both files.
- [ ] T031 Commit T027–T030 alone, signed off: `test(029-shell-settings-tools): phase 3 red — external tools
  session`. Run `.specify/extensions/story/scripts/red.sh 3 phase`; check `"red":true` and `"recorded":true`.
  Prerequisites: T027–T030.
  Adds: `specs/029-shell-settings-tools/reviews/phase-3/red-commits`, `red-phase.log` (by `red.sh`).

### Implementation for Phase 3

- [ ] T032 [US3] [US4] Create `packages/mission-ui/src/logic/external-tools-types.ts` (the screen's property types:
  `ExternalToolsView`, `RowState`, `Announcement`, `ScreenNotice`, `RowFailure`; `data-model.md` `ExternalToolsView`
  and `RowState` fields), imported by the shell type-only by its deep path, never the root.
  Prerequisites: T031.
  Adds: `packages/mission-ui/src/logic/external-tools-types.ts`.
- [ ] T033 [US3] [US4] [US5] Create `packages/mission-shell/src/settings/subjects.ts` and
  `packages/mission-shell/src/settings/external-tools.ts` (session transitions of `data-model.md`; decode first;
  refusals; newest-issued inventory; one device patch; the Apply check; failure placement per SC-009; announcements
  as data); extend `packages/mission-shell/src/settings/session.ts` and the port in
  `packages/mission-shell/src/controller/settings-port.ts` with `enterTools`, `leaveTools`, `projectChanged`,
  `intent`, `decodeDiagnostics`, `toolsView` (`data-model.md` `SettingsPort`).
  Prerequisites: T032.
  Adds: `packages/mission-shell/src/settings/subjects.ts`, `packages/mission-shell/src/settings/external-tools.ts`.
  Modifies: `packages/mission-shell/src/settings/session.ts`, `packages/mission-shell/src/controller/settings-port.ts`.
- [ ] T034 [US3] Extend `packages/mission-shell/src/controller/shell-controller.ts` (enter and leave the tools
  visit on route changes; `projectChanged` on `setClient` with a new `projectId`) and
  `packages/mission-shell/src/controller/snapshot.ts` (`settings.tools` when the destination is `settings/tools`;
  `data-model.md` controller settings state `tools`).
  Prerequisites: T033.
  Modifies: both files.
- [ ] T035 Verify and record: the quickstart CI-gated checks green; the SC-008 diff with the real base sha; no
  supplementary or "not run" items for this phase beyond those already listed. Commit, signed off.
  Prerequisites: T034.
  Modifies: `specs/029-shell-settings-tools/reviews/phase-3/evidence.md`.

## Phase 4: External tools screen and its wiring

**Goal**: the `studio-external-tools-screen` Lit element on Ocelle elements renders the rows and totals, path draft,
test, browse, apply and reset states, healthy and degraded stories, and fires the five 030 intents; its row model and
copy table are pure mission-ui modules; the shell's intent table forwards them, `openDiagnostics` routes to
Diagnostics, and the manifest gate accepts `studio-` (US3, US4 element, US5 AS1/AS3; FR-013–FR-019, FR-022
speaking, FR-023 element, FR-025, FR-027, FR-028, FR-037, FR-038 copy, FR-039, FR-041 element; SC-004 element,
SC-005 element cases, SC-006 rendering, SC-009 text).

**Independent test**: the four new logic tests and the extended module graph pass in `test:logic`;
`scripts/check-manifest.test.mjs` and the extended catalogue pass in `pnpm test:scripts`; `pnpm manifest:check`
passes; the five supplementary element files pass when run focused.

**Test-first**: yes. Red evidence: `external-tools-row`, `external-tools-copy`, `settings-intent-table`,
`external-tools-manifest` and the extended `settings-module-graph` fail. `scripts/check-manifest.test.mjs` fails on
the `studio-x` plant as additional red (not recorded by `red.sh`; recorded in the evidence).

**Touches**: `packages/mission-ui/src/logic/external-tools-row.ts`, `packages/mission-ui/src/logic/external-tools-copy.ts`,
`packages/mission-ui/src/elements/studio-external-tools-screen/studio-external-tools-screen.ts`,
`packages/mission-ui/src/elements/studio-external-tools-screen/fixtures.ts`,
`packages/mission-ui/src/elements/studio-external-tools-screen/studio-external-tools-screen.stories.ts`,
`packages/mission-ui/src/index.ts`, `packages/mission-ui/custom-elements.json`, `packages/mission-ui/CHANGELOG.md`,
`packages/mission-shell/src/generated/elements.d.ts`, `packages/mission-shell/src/intents/table.ts`,
`packages/mission-shell/src/controller/shell-controller.ts`, `packages/mission-shell/src/ui/MissionShell.svelte`,
`packages/mission-shell/src/stories/settings.stories.ts`, `scripts/check-manifest.mjs`,
`scripts/check-manifest.test.mjs`, `scripts/settings-story-catalogue.test.mjs`, `package.json`,
`eslint.data-driven.config.mjs` (only if T001 found 030's selectors flag the intent literals).

### Tests (red) for Phase 4

- [ ] T036 Run `.specify/extensions/story/scripts/base.sh 4` before any change.
  Prerequisites: phase 3 complete.
  Adds: `specs/029-shell-settings-tools/reviews/phase-4/base.sha` (by `base.sh`).
- [ ] T037 [P] [US3] [US4] Create `packages/mission-shell/test/logic/external-tools-row.test.ts` importing
  `packages/mission-ui/src/logic/external-tools-row.ts` by its deep path: mode seeding on first expansion, edits
  bumping `revision`, the Test and Apply gates (`testedOk` only for an `available` observation of the current draft
  at the current revision), the browse rule, applied and reset reactions, `expandSeq` handling, busy versus
  disabled, focus after results, controls offered by `offerAction`; the SC-005 element cases (any edit, edit back to
  A, empty draft, mode switch) (`data-model.md` element-internal row state `expanded`, `mode`, `draft`, `revision`,
  `testIssuedAt`, `browseIssuedAt`, `lastBrowsedSeq`, `lastApplied`, `lastReset`, `lastExpandSeq`, `lastSpokenSeq`,
  `testedOk`).
  Prerequisites: T036.
  Adds: `packages/mission-shell/test/logic/external-tools-row.test.ts`.
- [ ] T038 [P] [US3] [US4] Create `packages/mission-shell/test/logic/external-tools-copy.test.ts`: every failure
  code × request kind, every copy key and status text of `data-model.md` § Copy; what is never shown (SC-009 text).
  Prerequisites: T036.
  Adds: `packages/mission-shell/test/logic/external-tools-copy.test.ts`.
- [ ] T039 [P] [US3] [US4] Create `packages/mission-shell/test/logic/settings-intent-table.test.ts`: the four
  External tools intents forward to `settingsIntent`, `studio-open-diagnostics` to `openDiagnostics` (pushes
  `settings/diagnostics[/<tool>]` only when the detail decodes and Diagnostics is offered), no entry for
  `studio-open-setup-guidance`, keys `satisfies` 030's intent-name type (`data-model.md` intent commands
  `settingsIntent`, `openDiagnostics`).
  Prerequisites: T036.
  Adds: `packages/mission-shell/test/logic/settings-intent-table.test.ts`.
- [ ] T040 [P] [US3] Create `packages/mission-shell/test/logic/external-tools-manifest.test.ts`: the element's
  events in `packages/mission-ui/custom-elements.json` equal 030's constants for the five fired intents and omit
  `studio-open-setup-guidance` (research R12). Extend `packages/mission-shell/test/logic/settings-module-graph.test.ts`
  to the mission-ui logic modules. Create `scripts/check-manifest.test.mjs` (plants `studio-x` passes, `other-x`
  fails, a non-literal dispatch name fails) and add it to `test:scripts` in `package.json`.
  Prerequisites: T036.
  Adds: `packages/mission-shell/test/logic/external-tools-manifest.test.ts`, `scripts/check-manifest.test.mjs`.
  Modifies: `packages/mission-shell/test/logic/settings-module-graph.test.ts`, `package.json`.
- [ ] T041 Commit T037–T040 alone, signed off: `test(029-shell-settings-tools): phase 4 red — external tools screen
  and wiring`. Run `.specify/extensions/story/scripts/red.sh 4 phase`; check `"red":true` and `"recorded":true`;
  record the `scripts/check-manifest.test.mjs` failure in the evidence.
  Prerequisites: T037–T040.
  Adds: `specs/029-shell-settings-tools/reviews/phase-4/red-commits`, `red-phase.log` (by `red.sh`),
  `specs/029-shell-settings-tools/reviews/phase-4/evidence.md`.

### Implementation for Phase 4

- [ ] T042 [US3] [US4] Create `packages/mission-ui/src/logic/external-tools-row.ts` and
  `packages/mission-ui/src/logic/external-tools-copy.ts` (pure; rules and copy of `contracts/external-tools-screen.md`
  and `data-model.md` element-internal row state and § Copy).
  Prerequisites: T041.
  Adds: both files.
- [ ] T043 [US3] [US4] [US5] Create the element
  `packages/mission-ui/src/elements/studio-external-tools-screen/studio-external-tools-screen.ts` on Ocelle elements
  (`contracts/external-tools-screen.md`): properties typed by `src/logic/external-tools-types.ts`; at most one
  expanded row; mode and draft as element state following the native `input` event; disclosure toggles drive
  `expanded`; `ocelle-*` events contained; the five intents dispatched with literal names; `busy` for own pending
  requests; one polite live region speaking announcements by `seq`; read-only on the dashboard (US5). Add
  `packages/mission-ui/src/elements/studio-external-tools-screen/fixtures.ts`, export the element from
  `packages/mission-ui/src/index.ts`, regenerate `packages/mission-ui/custom-elements.json`, add the entry to
  `packages/mission-ui/CHANGELOG.md`.
  Prerequisites: T042.
  Adds: the element and fixtures files. Modifies: `packages/mission-ui/src/index.ts`,
  `packages/mission-ui/custom-elements.json`, `packages/mission-ui/CHANGELOG.md`.
- [ ] T044 [US3] [US4] Accept the `studio-` prefix beside `sk-` in `scripts/check-manifest.mjs`, keeping the
  literal-name rule. Regenerate `packages/mission-shell/src/generated/elements.d.ts`; add the table entries to
  `packages/mission-shell/src/intents/table.ts` (`satisfies` 030's intent-name type); add `settingsIntent`,
  `openDiagnostics` and the `HostingTag` to `packages/mission-shell/src/controller/shell-controller.ts`; render the
  element for `settings/tools` in `packages/mission-shell/src/ui/MissionShell.svelte` from `settings.tools`. If T001
  found 030's data-driven selectors flag the element file or `table.ts`, add a narrow allow-list entry for exactly
  those files to `eslint.data-driven.config.mjs` and record it.
  Prerequisites: T043.
  Modifies: `scripts/check-manifest.mjs`, `packages/mission-shell/src/generated/elements.d.ts`,
  `packages/mission-shell/src/intents/table.ts`, `packages/mission-shell/src/controller/shell-controller.ts`,
  `packages/mission-shell/src/ui/MissionShell.svelte`, `eslint.data-driven.config.mjs` (conditional).
- [ ] T045 [P] [US3] [US4] [US5] Stories SET-S-01 to SET-S-15 in
  `packages/mission-ui/src/elements/studio-external-tools-screen/studio-external-tools-screen.stories.ts` (title
  `External tools screen`, healthy and degraded states, inside `shellFrame` with the `settings` layout and width
  tags, light variants) and SET-S-26, SET-S-27 in `packages/mission-shell/src/stories/settings.stories.ts`; extend
  `scripts/settings-story-catalogue.test.mjs` to both titles (research R14).
  Prerequisites: T043.
  Adds: the stories file. Modifies: `packages/mission-shell/src/stories/settings.stories.ts`,
  `scripts/settings-story-catalogue.test.mjs`.
- [ ] T046 [P] [US3] [US4] [US5] Supplementary browser tests (not red evidence), loading the element without the
  mission-ui root: `packages/mission-ui/test/studio-external-tools-screen.render.test.ts`,
  `packages/mission-ui/test/studio-external-tools-screen.states.test.ts`,
  `packages/mission-ui/test/studio-external-tools-screen.editing.test.ts`,
  `packages/mission-ui/test/studio-external-tools-screen.a11y.test.ts`,
  `packages/mission-ui/test/studio-external-tools-screen.events.test.ts` (rows and totals, keyboard, payloads, the
  document-level event list with a positive control, the disclosure `click()` case, typing without blur, busy
  focus, live-region counts including two identical results, the tested state, light and dark).
  Prerequisites: T043.
  Adds: the five files.
- [ ] T047 Verify and record: the quickstart CI-gated checks green; the supplementary run of quickstart's
  mission-ui `unit` command and its output; the "not run" list with its reason (mounted-shell External tools flows,
  story review, visual baselines); the SC-008 diff with the real base sha; the data-driven allow-list decision of
  T044. Send the "not run" list to the orchestrator for #14's re-run list. Commit, signed off.
  Prerequisites: T044, T045, T046.
  Modifies: `specs/029-shell-settings-tools/reviews/phase-4/evidence.md`.

## Dependencies and order

- T000 → phase 1 → phase 2 → phase 3 → phase 4, strictly (`base.sh` refuses a phase while the previous one is
  incomplete). Phase 4 regenerates the typings together with the intent table, `HostingTag` and the forwarding
  commands, so svelte-check's intent coverage holds on every phase commit; until phase 4 the External tools section
  renders the in-development placeholder.
- Within a phase: base → red tests ([P] among themselves) → red commit and `red.sh` → implementation → verify.
- Story coverage: US1 and US2 in phases 1–2 (US6 in phase 2); US3, US4 and US5 in phases 3–4. US1/US2 (P1) are the
  MVP increment after phase 1 (routes, return, offer with placeholders); phase 2 completes the visible entry point.

## Parallel examples

- Phase 1: T002, T003, T004, T005, T006 together (five new files); T011 and T012 after T010 touch different files
  but T011's tests need T012's session for composition, so run them in sequence when in doubt.
- Phase 2: T016–T018 together; T020 and T021 together; T023 and T024 together.
- Phase 3: T027–T029 together.
- Phase 4: T037–T040 together; T045 and T046 together after T043.
