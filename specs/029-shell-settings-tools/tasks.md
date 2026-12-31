# Tasks: Settings shell and External tools screen

**Input**: [spec.md](spec.md), [plan.md](plan.md) (approved, gate 8c727d1a), [research.md](research.md),
[data-model.md](data-model.md), [contracts/settings-routes.md](contracts/settings-routes.md),
[contracts/external-tools-screen.md](contracts/external-tools-screen.md),
[contracts/shell-options.md](contracts/shell-options.md), [quickstart.md](quickstart.md)

**Tests**: required (constitution VIII; class `feature`, areas svelte, lit, a11y, visual). Every phase is test-first:
a signatures-only scaffold commit (`scaffold.sh`), a tests-only red commit of the CI-gated Node tests named in
plan.md "Phases" (proven by `red.sh`), then green. Red evidence is only CI-gated Node tests: mission-shell's `logic`
project (`pnpm --filter @moes-media/mission-shell test:logic`), and the story tooling's `node` suite for root
`scripts/*.test.mjs` (phase 4's `scripts/check-manifest.test.mjs`; research R9, R12). Supplementary browser tests (the dormant `unit`
project of mission-shell) are run focused and recorded, never counted as red evidence. Frame-level checks, story
review and visual baselines are reported "not run" with their reason, never as passes (forks F5 = a, F6 = a, F9 = a).
The supplementary browser files (T023, T046) all live in `packages/mission-shell/test/shell/` (svelte-check-only for
the story tooling, type-checked in CI), are written in their phase's red commit and run focused there as additional
red that `red.sh` does not record. The frame changes of T009 and T021 get no test in this mission: their tests (the
former T048 and T049, removed) are handed to #14 as text in
[handoff-14.md](handoff-14.md), and phases 1 and 2 report them "not run" (analysis C1, operator option c amended to
option b; plan.md Complexity Tracking records the exception).

**Story tooling rules** (research R9 "Scaffolds and import specifiers", story-runner amendment of 2026-12-31):

- No task adds, modifies, deletes or renames a file in `packages/mission-ui/test/`: the story tooling gives those
  files no runner (`tooling/speckit/bin/story-suites.mjs` `runnerOf()`), so one changed file in a phase range makes
  `story-test.sh` exit 2 for `red.sh` and `tdd-check.sh`.
- Each phase has one signatures-only scaffold commit after `base.sh` and before the red tests (T050, T051, T052,
  T053), recorded with `.specify/extensions/story/scripts/scaffold.sh <N>`: the phase's new modules with their exports
  and no behaviour, the `testing.ts` exports the tests import, and any new package dependency; it changes no test file
  and passes the quickstart CI-gated checks. The red commit then exits 1 on assertions, as `red.sh` requires. A
  scaffold may also carry a behaviour-preserving extraction of existing code into a new module when a red test needs
  that module as its seam (phase 4's `scripts/manifest-rules.mjs`, research R12): the extracted code keeps today's
  behaviour exactly, every pre-existing check passes, and the behaviour change still lands in green after the red
  test.
- Tests import every module this mission adds by a relative specifier (a mission-ui module from a mission-shell test
  as `../../../mission-ui/src/...`), never the mission-ui root and never the bare `@moes-media/mission-ui/src/...`
  form, which `tdd-check`'s FR-018 rule does not count. Modules present at the phase base (030's
  `@moes-media/mission-ui/src/contract/settings/index`) keep their existing paths.
- A module that a `test/shell/` file imports is scaffolded without the members or props that file uses, so the file
  is red on the scaffold by a test-located svelte-check diagnostic (it does not run in the story tooling).

**Tasks gate and the C1 exception** (constitution VIII and Governance): the operator's tasks-gate answer, recorded with
the operator's id by `tooling/speckit/bin/record-gate.sh` in `approvals.md`, names the C1 exception in its note
(option c, scope T009 and T021 frame changes, sunset #14's re-run list). The operator amended it to option b on
2026-12-31 (the frame tests go to #14 as text, `handoff-14.md`; same scope and sunset); the orchestrator records that
answer as a new tasks-gate row whose note names option b, before phase 1's red commit (T008). Those rows are the
exception's approval evidence. T047 carries the Complexity Tracking row into the pull request description, and the
orchestrator posts `handoff-14.md` on #14 (the lane cannot write to GitHub).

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
  to triage. Runtime imports of 030's mission-ui vocabulary in Node code (`src/settings/**`, `src/testing.ts`,
  `src/client/settings-controllable.ts`, `test/logic/**`) use the deep path
  `@moes-media/mission-ui/src/contract/settings/index` (research R1); runtime mission-ui imports stay out of
  `src/core`, `src/controller` and `src/intents` (layering lint).
- **030 guard** (research R1, R2; architecture execution receipt 3, ARCH-001): 030's
  `packages/mission-shell/test/logic/settings-surface.test.ts` scans the text of `Shell.svelte`, `src/ui/**` and
  `src/controller/**` for `contract/settings`, `host-settings`, `late-results`, `settings-fixture`, the seven `safe*`
  entry-point names and `createLateResults`. No task amends it. `src/controller/**` and `src/ui/**` take 030's
  vocabulary types (for example `IntentName`) only with `import type` from the mission-ui root
  `@moes-media/mission-ui`, never the deep contract path, and no file there, comments included, contains a scanned
  text.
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

**Test-first**: yes. Scaffold T050, then red evidence: the five new `test/logic/` files fail on their assertions
against the scaffold. The `settings` layout frame tests are not written here: they are `handoff-14.md` § A, reported
"not run" (plan.md Complexity Tracking).

**Touches**: `packages/mission-shell/src/core/routes.ts`, `packages/mission-shell/src/controller/settings-port.ts`,
`packages/mission-shell/src/controller/shell-controller.ts`, `packages/mission-shell/src/controller/snapshot.ts`,
`packages/mission-shell/src/settings/sections.ts`, `packages/mission-shell/src/settings/session.ts`,
`packages/mission-shell/src/client/settings-controllable.ts`, `packages/mission-shell/src/testing.ts`,
`packages/mission-shell/src/ui/options.ts`, `packages/mission-shell/src/ui/mount.ts`,
`packages/mission-shell/src/ui/MissionShell.svelte`, `packages/mission-shell/src/ui/SettingsPlaceholder.svelte`,
`packages/mission-shell/src/ui/navigation.ts`, `packages/mission-shell/src/generated/elements.d.ts`,
`packages/mission-shell/test/logic/routes.test.ts`, `packages/mission-shell/test/shell/entry.test.ts`,
`packages/mission-ui/src/shell-types.ts`, `packages/mission-ui/src/elements/sk-mission-shell/sk-mission-shell.ts`,
`packages/mission-ui/src/elements/sk-mission-shell/shell-parts.ts`,
`packages/mission-ui/src/elements/sk-mission-shell/shell-overlays.ts`, `packages/mission-ui/custom-elements.json`,
`packages/mission-ui/CHANGELOG.md`, `eslint.config.mjs`,
`packages/mission-shell/test/logic/settings-routes.test.ts`,
`packages/mission-shell/test/logic/settings-navigation.test.ts`,
`packages/mission-shell/test/logic/settings-offer.test.ts`,
`packages/mission-shell/test/logic/settings-composition.test.ts`,
`packages/mission-shell/test/logic/settings-module-graph.test.ts`,
`specs/029-shell-settings-tools/reviews/phase-1/evidence.md`.

### Entry check for Phase 1

- [X] T001 Record the landed 030 commit and diff it against research R1. Run
  `.specify/extensions/story/scripts/base.sh 1` first. Then: `git log --format='%H %s' -1` on 030's squash commit on
  `main`; read the landed `packages/mission-shell/src/settings/host-settings.ts`,
  `packages/mission-shell/src/core/late-results.ts`, `packages/mission-ui/src/contract/settings/index.ts`, 030's
  fixture exports from `packages/mission-shell/src/testing.ts`, its `test/logic/settings-surface.test.ts` guard form
  and `eslint.data-driven.config.mjs`; compare each against research R1 (entry points, capability names, intent
  names, fixture-host options, OQ-1 check order, guard form, data-driven selectors) and against R12 and R13. For the
  guard form, record that "SC-003 (mount half)" matches by text over `Shell.svelte`, `src/ui/**` and
  `src/controller/**`, with its list of scanned texts, and that the design keeps it green with no amendment (research
  R2, R13); if the landed guard differs from that, record the difference and stop the phase for the planner. Write
  the commit sha and one line per R1 item (`same` or the difference and its consequence) to the phase evidence. Also
  record whether 030's fixtures provide each FR-038 failure code and an inventory with fewer than four rows (FR-026);
  any that is missing is supplied by T012's controllable host (research R10), never by a 030 fixture addition. A
  difference that needs a 030 contract addition stops the phase (FR-030; plan Risks).
  Prerequisites: T000.
  Adds: `specs/029-shell-settings-tools/reviews/phase-1/base.sha` (by `base.sh`),
  `specs/029-shell-settings-tools/reviews/phase-1/evidence.md`.

### Scaffold for Phase 1

- [X] T050 Scaffold commit (signatures only, no test file, no behaviour; tasks header "Story tooling rules"): create
  `packages/mission-shell/src/controller/settings-port.ts` (types only, the phase 1 members of `data-model.md`
  `SettingsPort`), `packages/mission-shell/src/settings/sections.ts` (its exports, no table entries),
  `packages/mission-shell/src/settings/session.ts` (`createSettingsSession` with its signature, returning a port
  that offers nothing) and `packages/mission-shell/src/client/settings-controllable.ts`
  (`createControllableSettingsHost` with its signature and no control behaviour), and export it from
  `packages/mission-shell/src/testing.ts`. Existing modules keep their behaviour; every pre-existing test passes.
  Commit, signed off: `chore(029-shell-settings-tools): phase 1 scaffold`; run
  `.specify/extensions/story/scripts/scaffold.sh 1` and check `"recorded":true`.
  Prerequisites: T001.
  Adds: `packages/mission-shell/src/controller/settings-port.ts`, `packages/mission-shell/src/settings/sections.ts`,
  `packages/mission-shell/src/settings/session.ts`, `packages/mission-shell/src/client/settings-controllable.ts`,
  `specs/029-shell-settings-tools/reviews/phase-1/scaffold.sha` (by `scaffold.sh`).
  Modifies: `packages/mission-shell/src/testing.ts`.

### Tests (red) for Phase 1

- [X] T002 [P] [US2] Create `packages/mission-shell/test/logic/settings-routes.test.ts`: the settings grammar of
  `contracts/settings-routes.md` (every section, `settings/tools/<tool>`, `settings/diagnostics[/<tool>]`), the
  `settings` marker results for non-canonical forms, a syntactically invalid tool segment resolving like an unknown
  id, parse → format round trips, and the malformed-route corpus falling back (`data-model.md` `Destination`).
  Prerequisites: T050.
  Adds: `packages/mission-shell/test/logic/settings-routes.test.ts`.
- [X] T003 [P] [US1] [US2] Create `packages/mission-shell/test/logic/settings-navigation.test.ts` with a fake
  `SettingsPort`: enter Settings from each destination, close back to the return destination, Back and Forward,
  `returnPoint` set on arrival from outside and cleared on arriving elsewhere, close to the project picker when no
  project is open (`closeLabel` `projects`), one `routeChanged` per change and none on replace, the synchronous
  callback order, the null-client exemption for settings destinations, project sections without a project falling
  back, the pending route while capabilities are unresolved (one resolution, `loading` layout, no notification)
  (`data-model.md` controller settings state `returnPoint`, `closeLabel`, `closeRoute`, `pendingRoute`,
  `actionPressed`; FR-033).
  Prerequisites: T050.
  Adds: `packages/mission-shell/test/logic/settings-navigation.test.ts`.
- [X] T004 [P] [US2] Create `packages/mission-shell/test/logic/settings-offer.test.ts`: the section-to-capability
  table (`data-model.md` section-to-capability table), the `settings.inDevelopment` switch, `actionMounted` false
  for an empty or pending offer, the offer recomputed on `setClient` (FR-008), no port → empty offer and fallback.
  Prerequisites: T050.
  Adds: `packages/mission-shell/test/logic/settings-offer.test.ts`.
- [X] T005 [P] [US2] Create `packages/mission-shell/test/logic/settings-composition.test.ts`: the real
  `createSettingsSession` with `createShellController` on 030's `createSettingsFixtureHost` and on
  `createControllableSettingsHost`: capabilities absent, throwing or malformed → empty offer (US2 AS5); held then
  granted, held then empty (US2 AS7); the offer changing on `setClient` (FR-008); the controllable host holding,
  releasing, rejecting and reordering the answer of each settings member (capabilities, snapshot, inventory, test,
  browse, apply, reset, rescan), answering each FR-038 failure code, and delivering an inventory of three rows that
  030's decoder accepts (FR-026, research R10); with the mission service offline (US2 AS6): a fixture client driven
  by `setConnectionState` to `reconnecting` and to `degraded: service-missing` (the snapshot's connection banner
  condition set), entering Settings gives layout `settings` with the offered application sections and no fallback.
  Prerequisites: T050.
  Adds: `packages/mission-shell/test/logic/settings-composition.test.ts`.
- [X] T006 [P] [US2] Create `packages/mission-shell/test/logic/settings-module-graph.test.ts`: walk the runtime
  import graph from `src/settings/session.ts` (skip `import type`), assert it reaches mission-ui only through the
  deep contract path and no `src/ui/**` module; planted type-only and runtime edges as controls (research R1, R2).
  Prerequisites: T050.
  Adds: `packages/mission-shell/test/logic/settings-module-graph.test.ts`.
- [X] T007 [US1] [US2] Make the research R13 amendments, and only those, each of one of FR-004's three kinds (this mission uses kinds 1
  and 2 only):
  `packages/mission-shell/test/logic/routes.test.ts` (layout keys gain `settings`; the layout literal gains
  `settings: 'settings'`); `packages/mission-shell/test/shell/entry.test.ts` (`Destination['screen']` gains
  `'settings'`; `setClient(client, route?, projectId?)`; `keyof ShellOptions` nine keys; the mutual equality with
  `Omit<ShellControllerOptions, 'afterRender' | 'settingsPort'>`). 030's
  `packages/mission-shell/test/logic/settings-surface.test.ts` gets no amendment: the landed guard matches by text and
  the design keeps it green (tasks header "030 guard"). List each amendment with its kind in the phase evidence.
  Prerequisites: T050.
  Modifies: `packages/mission-shell/test/logic/routes.test.ts`, `packages/mission-shell/test/shell/entry.test.ts`.
- T048 Removed (story-runner amendment, operator option b, 2026-12-31). The `settings` layout frame tests for T009
  are not written in this mission; they are `handoff-14.md` § A, for #14 to write and run. The ID is not reused.
- [X] T008 Commit T002–T007 alone, signed off: `test(029-shell-settings-tools): phase 1 red — settings
  routes and navigation`. Run `.specify/extensions/story/scripts/red.sh 1 phase`; check `"red":true` and
  `"recorded":true` and that `red-phase.log` shows the five new files failing on assertions against the scaffold,
  not on a missing module or a typo. The commit changes no file in `packages/mission-ui/test/`. Record in the phase
  evidence that the `settings` layout frame tests are not written here (`handoff-14.md` § A, operator option b).
  Prerequisites: T002–T007; the option b tasks-gate row recorded by the orchestrator (tasks header).
  Adds: `specs/029-shell-settings-tools/reviews/phase-1/red-commits`, `red-phase.log` (by `red.sh`).
  Modifies: `specs/029-shell-settings-tools/reviews/phase-1/evidence.md`.

### Implementation for Phase 1

- [X] T009 [US2] Add the `settings` destination to `packages/mission-shell/src/core/routes.ts`: the member, its
  sections and optional tool, `LAYOUT.settings`, parse and format per `contracts/settings-routes.md`, the `settings`
  marker results (`data-model.md` `Destination`). Widen `Screen` and `Layout` in
  `packages/mission-ui/src/shell-types.ts` and accept layout `settings` in
  `packages/mission-ui/src/elements/sk-mission-shell/sk-mission-shell.ts` (additive, as `handoff-14.md` § A states
  for #14's tests; the phase review checks the diff against all four items of § A, since no test in this mission
  does), with the
  rendering in the sibling files that draw it: in `packages/mission-ui/src/elements/sk-mission-shell/shell-parts.ts`
  the sidebar (`renderSidebar`) and the icon column (`renderIconColumn`) render no nav items (the footer item
  included), no section navigation landmark (no `<nav aria-label="Section navigation">`) and no project or mission
  head in layout `settings`, with the sidebar label "Settings sidebar"; in
  `packages/mission-ui/src/elements/sk-mission-shell/shell-overlays.ts` the flyout (`renderFlyout`) and the drawer
  (`renderDrawer`) use the same label and render the `sidebar-section` slot, and in layout `settings` they too draw
  no head (`renderHead`), no section navigation (`renderSectionNav`), no footer item (`renderFooter`) and no rail
  strip (`renderStrip`); the drawer keeps its close button. One way is to make `renderHead`, `renderSectionNav` and
  `renderFooter` return `nothing` in layout `settings`, which serves the sidebar, flyout and drawer alike
  (research R6); regenerate `packages/mission-ui/custom-elements.json` and `packages/mission-shell/src/generated/elements.d.ts`;
  create `packages/mission-ui/CHANGELOG.md` with the entry.
  Prerequisites: T008.
  Modifies: `packages/mission-shell/src/core/routes.ts`, `packages/mission-ui/src/shell-types.ts`,
  `packages/mission-ui/src/elements/sk-mission-shell/sk-mission-shell.ts`,
  `packages/mission-ui/src/elements/sk-mission-shell/shell-parts.ts`,
  `packages/mission-ui/src/elements/sk-mission-shell/shell-overlays.ts`, `packages/mission-ui/custom-elements.json`,
  `packages/mission-shell/src/generated/elements.d.ts`. Adds: `packages/mission-ui/CHANGELOG.md`.
- [X] T010 [US2] Complete `packages/mission-shell/src/controller/settings-port.ts` (types only; phase 1 members
  `isKnownTool`, `offer`, `onOfferChange`, `subscribe`, `destroy`; `data-model.md` `SettingsPort`) and
  `packages/mission-shell/src/settings/sections.ts` (the section-to-capability table, from 030's constants imported
  by the deep contract path), both scaffolded by T050. `settings-port.ts` takes any 030 vocabulary type only with
  `import type` from the mission-ui root `@moes-media/mission-ui`, never the deep contract path, and contains no text
  030's guard scans for (tasks header "030 guard"); `pnpm --filter @moes-media/mission-shell test:logic` keeps
  `test/logic/settings-surface.test.ts` passing unchanged.
  Prerequisites: T009.
  Modifies: `packages/mission-shell/src/controller/settings-port.ts`, `packages/mission-shell/src/settings/sections.ts`.
- [X] T011 [US1] [US2] Extend `packages/mission-shell/src/controller/shell-controller.ts` and
  `packages/mission-shell/src/controller/snapshot.ts`: the controller-only `settingsPort` option, the
  `settings.inDevelopment` and `projectId` options, `setClient(client, route?, projectId?)`, settings navigation
  (enter, close target, return point, Back and Forward through the existing `navigate`/`setRoute`/`routeChanged`),
  the capability wait (FR-033), the null-client exemption, and `ShellSnapshot.settings` (`data-model.md` controller
  settings state `actionMounted`, `actionPressed`, `offer`, `pendingRoute`, `returnPoint`, `closeLabel`,
  `closeRoute`, `projectName`; controller options `settings`, `projectId`, `settingsPort`).
  Prerequisites: T010.
  Modifies: `packages/mission-shell/src/controller/shell-controller.ts`,
  `packages/mission-shell/src/controller/snapshot.ts`.
- [X] T012 [US2] Implement, over T050's scaffold, `packages/mission-shell/src/settings/session.ts` (`createSettingsSession`, offer part:
  capabilities read once through 030's `safeCapabilities`, `isKnownTool`, `offer`, `onOfferChange`) and
  `packages/mission-shell/src/client/settings-controllable.ts` (`createControllableSettingsHost`, complete in this
  phase: the answer of every settings member (capabilities, snapshot, inventory, test, browse, apply, reset, rescan)
  can be held, released, rejected and reordered; capabilities can also be granted, empty, throwing or malformed; any
  member can answer each FR-038 failure code; an inventory of fewer than four rows is built by dropping rows from a
  030 fixture inventory; research R10), exported from `packages/mission-shell/src/testing.ts` since T050. Phase 3
  uses it unchanged.
  Prerequisites: T010.
  Modifies: `packages/mission-shell/src/settings/session.ts`, `packages/mission-shell/src/client/settings-controllable.ts`.
- [X] T013 [US1] [US2] Wire the shell: `ShellOptions` gains `settings` and `projectId` in
  `packages/mission-shell/src/ui/options.ts` (`contracts/shell-options.md`); `setClient` forwards `projectId` in
  `packages/mission-shell/src/ui/mount.ts`; `packages/mission-shell/src/ui/MissionShell.svelte` creates the session,
  passes it as `settingsPort`, destroys it on unmount, and renders the settings path with
  `packages/mission-shell/src/ui/SettingsPlaceholder.svelte` for every section; while
  `snapshot.settings.pendingRoute` is set (layout `loading`) it renders a loading presentation and no section
  (FR-033, US2 AS7); `packages/mission-shell/src/ui/navigation.ts` maps the `settings` screen. Add
  `**/settings-controllable` to `SHELL_BOUNDARY_PATTERNS` in `eslint.config.mjs` (research R10), so production shell
  sources cannot import the controllable host and `packages/mission-shell/src/testing.ts` (already ignored by the
  boundary block) is its only importer; `src/settings/**` stays outside the layering block (research R2), so no other
  lint rule is added.
  Prerequisites: T011, T012.
  Modifies: `packages/mission-shell/src/ui/options.ts`, `packages/mission-shell/src/ui/mount.ts`,
  `packages/mission-shell/src/ui/MissionShell.svelte`, `packages/mission-shell/src/ui/navigation.ts`,
  `eslint.config.mjs`. Adds: `packages/mission-shell/src/ui/SettingsPlaceholder.svelte`.
- [X] T014 Verify and record: the quickstart CI-gated checks green on the phase head (`test:logic`, `typecheck`,
  `pnpm lint`, `pnpm lint:no-io`, `pnpm lint:data-driven`, `pnpm lint:styles`, `pnpm manifest:check`,
  `pnpm test:scripts`, `npm run hygiene`); the R13 amendment list with kinds; the "not run" list with its reason (the
  `settings` layout frame tests, not written here: `handoff-14.md` § A); the SC-008 diff of quickstart § Diff check with the real
  merge-base sha (expected empty). Send the "not run" list to the orchestrator for #14's re-run list, which
  `handoff-14.md` already holds. Commit, signed off.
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

**Test-first**: yes. Scaffold T051, then red evidence: `settings-sidebar-model`, `settings-focus-plan`,
`settings-overlays` fail on their assertions. The three supplementary shell files (T023) fail when run focused, as
additional red not recorded by `red.sh`; against the scaffold they also carry svelte-check diagnostics (tasks header).
The frame tests of the settings flyout toggle and `focusContent()` are not written here: they are `handoff-14.md`
§§ B and C, reported "not run" (plan.md Complexity Tracking).

**Touches**: `packages/mission-ui/src/elements/sk-mission-shell/sk-mission-shell.ts`,
`packages/mission-ui/src/elements/sk-mission-shell/shell-parts.ts`,
`packages/mission-ui/src/elements/sk-mission-shell/shell-overlays.ts`,
`packages/mission-shell/test/shell/settings-focus-return.test.ts`,
`packages/mission-shell/test/shell/settings-action.test.ts`,
`packages/mission-shell/test/shell/settings-sidebar.test.ts`, `specs/029-shell-settings-tools/reviews/phase-2/evidence.md`,
`packages/mission-ui/custom-elements.json`, `packages/mission-ui/CHANGELOG.md`,
`packages/mission-ui/src/story-support/shell-frame.ts`, `packages/mission-shell/src/generated/elements.d.ts`,
`packages/mission-shell/src/controller/shell-controller.ts`, `packages/mission-shell/src/controller/snapshot.ts`,
`packages/mission-shell/src/ui/MissionShell.svelte`, `packages/mission-shell/src/ui/SettingsAction.svelte`,
`packages/mission-shell/src/ui/SettingsSidebar.svelte`, `packages/mission-shell/src/ui/settings-navigation.ts`,
`packages/mission-shell/src/ui/focus-return.ts`, `packages/mission-shell/src/stories/settings.stories.ts`,
`packages/mission-shell/package.json`, `packages/mission-shell/test/setup/browser.ts`, `pnpm-lock.yaml`,
`scripts/settings-story-catalogue.test.mjs`, `package.json`,
`packages/mission-shell/test/logic/settings-sidebar-model.test.ts`,
`packages/mission-shell/test/logic/settings-focus-plan.test.ts`,
`packages/mission-shell/test/logic/settings-overlays.test.ts`.

### Tests (red) for Phase 2

- [X] T015 Run `.specify/extensions/story/scripts/base.sh 2` before any change.
  Prerequisites: phase 1 complete (`units.sh --require-phase 1`).
  Adds: `specs/029-shell-settings-tools/reviews/phase-2/base.sha` (by `base.sh`).
- [X] T051 Scaffold commit (signatures only, no test file, no behaviour; tasks header "Story tooling rules"): add
  the Ocelle elements and tokens packages (vendored at ca11119, workspace) to `packages/mission-shell/package.json`
  and `pnpm-lock.yaml` (a new dependency lands before the red commit); create
  `packages/mission-shell/src/ui/settings-navigation.ts` (the sidebar model's exports, no behaviour),
  `packages/mission-shell/src/ui/focus-return.ts` (`focusPlan` with its signature only; not the DOM record and
  restore functions T023 uses), `packages/mission-shell/src/ui/SettingsAction.svelte` and
  `packages/mission-shell/src/ui/SettingsSidebar.svelte` (empty components that declare no props, so T023's files
  are red on the scaffold by a svelte-check diagnostic). Nothing composes them yet; every pre-existing test passes.
  Commit, signed off: `chore(029-shell-settings-tools): phase 2 scaffold`; run
  `.specify/extensions/story/scripts/scaffold.sh 2` and check `"recorded":true`.
  Prerequisites: T015.
  Adds: `packages/mission-shell/src/ui/settings-navigation.ts`, `packages/mission-shell/src/ui/focus-return.ts`,
  `packages/mission-shell/src/ui/SettingsAction.svelte`, `packages/mission-shell/src/ui/SettingsSidebar.svelte`,
  `specs/029-shell-settings-tools/reviews/phase-2/scaffold.sha` (by `scaffold.sh`).
  Modifies: `packages/mission-shell/package.json`, `pnpm-lock.yaml`.
- [X] T016 [P] [US1] [US6] Create `packages/mission-shell/test/logic/settings-sidebar-model.test.ts` for the pure
  model of `src/ui/settings-navigation.ts`: the groups and their items per offer, the current item, the back item's
  label (`missions` or `projects`) and route (`closeRoute`), the project group named from `projectName`; every
  section item's `href` is `routeHref` of its destination (`#/settings/<section>`, never the bare `/settings/...`)
  and the back item's `href` is `routeHref` of the close target (`#` followed by `closeRoute`), while the destination
  the item navigates to stays the canonical one (research R6).
  Prerequisites: T051.
  Adds: `packages/mission-shell/test/logic/settings-sidebar-model.test.ts`.
- [X] T017 [P] [US1] Create `packages/mission-shell/test/logic/settings-focus-plan.test.ts` for `focusPlan`
  (`data-model.md` focus return): restore the recorded element when connected and focusable, else `focusContent()`;
  `focusContent()` on settings-internal navigation (a section switch; research R5, PLAN-A11Y-1-001).
  Prerequisites: T051.
  Adds: `packages/mission-shell/test/logic/settings-focus-plan.test.ts`.
- [X] T018 [P] [US6] Create `packages/mission-shell/test/logic/settings-overlays.test.ts`: every settings
  navigation (enter, section change, close, Back) closes the drawer and the flyout in the controller; Escape keeps
  the existing overlay behaviour; the close target.
  Prerequisites: T051.
  Adds: `packages/mission-shell/test/logic/settings-overlays.test.ts`.
- [X] T023 [P] [US1] [US6] Supplementary browser tests (not red evidence), written before the implementation: create
  `packages/mission-shell/test/shell/settings-focus-return.test.ts` (plain DOM and shadow roots),
  `packages/mission-shell/test/shell/settings-action.test.ts` and
  `packages/mission-shell/test/shell/settings-sidebar.test.ts` (each component mounted alone with a fake controller:
  names, landmark, groups, `aria-pressed`, `aria-current`, Enter on items, Enter and Space on the action, every
  sidebar item's and the back item's `href` starting with `#/`, the current marker's inline-start border and a
  focused control's outline with tokens loaded, light and dark). The test files do not import `@ocelle/elements`
  themselves: each imports only the component under test and asserts that `customElements.get('ocelle-button')`
  (action file) or `customElements.get('ocelle-nav-item')` (sidebar file) is defined after that import, so the
  component's own registration import is what is tested (research R6). They load no `sk-mission-shell`, no
  mission-ui root and no `@spec-kitty/*` module, and import the new modules by relative specifiers
  (`../../src/ui/...`). Load the Ocelle tokens stylesheet (`@ocelle/tokens/tokens.css`) in
  `packages/mission-shell/test/setup/browser.ts` in the same red commit; every supplementary browser test of this
  mission, including phase 4's T046, relies on it.
  Prerequisites: T051.
  Adds: `packages/mission-shell/test/shell/settings-focus-return.test.ts`,
  `packages/mission-shell/test/shell/settings-action.test.ts`,
  `packages/mission-shell/test/shell/settings-sidebar.test.ts`.
  Modifies: `packages/mission-shell/test/setup/browser.ts`.
- T049 Removed (story-runner amendment, operator option b, 2026-12-31). The frame tests for T021 (settings flyout
  toggle, public `focusContent()`) are not written in this mission; they are `handoff-14.md` §§ B and C, for #14 to
  write and run. The ID is not reused.
- [X] T019 Commit T016–T018 and T023 alone, signed off: `test(029-shell-settings-tools): phase 2 red — settings
  frame, action and sidebar`. Run `.specify/extensions/story/scripts/red.sh 2 phase`; check `"red":true` and
  `"recorded":true`. Run quickstart's phase 2 mission-shell `unit` command on the red commit and record T023's failing
  output as additional red (not recorded by `red.sh`); record that the frame tests of the settings flyout toggle and
  `focusContent()` are not written here (`handoff-14.md` §§ B and C, operator option b). The commit changes no file in
  `packages/mission-ui/test/`.
  Prerequisites: T016–T018, T023.
  Adds: `specs/029-shell-settings-tools/reviews/phase-2/red-commits`, `red-phase.log` (by `red.sh`),
  `specs/029-shell-settings-tools/reviews/phase-2/evidence.md`.

### Implementation for Phase 2

- [X] T020 [P] [US1] [US6] Implement, over T051's scaffold, `packages/mission-shell/src/ui/settings-navigation.ts`
  (sidebar model) and `packages/mission-shell/src/ui/focus-return.ts` (`focusPlan`, record on entry, restore on
  leave, plain DOM and shadow roots); extend `packages/mission-shell/src/controller/shell-controller.ts` and
  `packages/mission-shell/src/controller/snapshot.ts` so settings navigation closes drawer and flyout.
  Prerequisites: T019.
  Modifies: `packages/mission-shell/src/ui/settings-navigation.ts`, `packages/mission-shell/src/ui/focus-return.ts`,
  `packages/mission-shell/src/controller/shell-controller.ts`, `packages/mission-shell/src/controller/snapshot.ts`.
- [X] T021 [P] [US6] The settings flyout toggle at the collapsed tier and a public `focusContent()`, as
  `handoff-14.md` §§ B and C state for #14's tests (research R6; reviewed against those sections at the phase
  review). In `packages/mission-ui/src/elements/sk-mission-shell/shell-parts.ts`, `renderIconColumn`
  renders the toggle in layout `settings` as an `ocelle-button` (constitution V; "Settings sections",
  `aria-expanded` bound from `flyoutOpen`, Enter and Space dispatching the frame's existing flyout toggle event;
  `aria-controls` not bound in the template). In
  `packages/mission-ui/src/elements/sk-mission-shell/shell-overlays.ts`, `currentIcon()` returns the toggle in layout
  `settings` (today it looks only for the current `sk-shell-nav-item`), so Escape and outside-close return focus to
  it and the outside-click check treats it as the trigger; `renderFlyout` gives the flyout container the id
  `shell-flyout`. In `packages/mission-ui/src/elements/sk-mission-shell/sk-mission-shell.ts`: the registration
  import `@ocelle/elements/ocelle-button.js`, the public `focusContent()`, and in `updated()`, after every render at
  the collapsed tier in layout `settings`, the toggle's `aria-controls` set imperatively to `shell-flyout` while the
  flyout is open and to the empty value while it is closed (the flyout is rendered only while open, and
  `ocelle-button` resolves the reference only when the attribute is set; research R6, analysis I1); regenerate `packages/mission-ui/custom-elements.json` and
  `packages/mission-shell/src/generated/elements.d.ts`; add the entry to `packages/mission-ui/CHANGELOG.md`; give
  `packages/mission-ui/src/story-support/shell-frame.ts` the `settings` layout.
  Prerequisites: T019.
  Modifies: `packages/mission-ui/src/elements/sk-mission-shell/sk-mission-shell.ts`,
  `packages/mission-ui/src/elements/sk-mission-shell/shell-parts.ts`,
  `packages/mission-ui/src/elements/sk-mission-shell/shell-overlays.ts`,
  `packages/mission-ui/custom-elements.json`, `packages/mission-shell/src/generated/elements.d.ts`,
  `packages/mission-ui/CHANGELOG.md`, `packages/mission-ui/src/story-support/shell-frame.ts`.
- [X] T022 [US1] [US6] (The Ocelle packages are mission-shell dependencies since T051 and the test setup loads the
  tokens since T023.) Implement, over T051's scaffold, `packages/mission-shell/src/ui/SettingsAction.svelte`
  (`ocelle-button` toggle, accessible name "Settings", `aria-pressed` from `actionPressed`, mounted only when
  `actionMounted`; imports `@ocelle/elements/ocelle-button.js` for registration) and
  `packages/mission-shell/src/ui/SettingsSidebar.svelte` (the landmark, two groups, items with `aria-current` and
  the `href` of the sidebar model (`routeHref`, `#/...`), back link activating with Enter only, fork F4 = c; imports
  `@ocelle/elements/ocelle-nav-item.js` for registration); each component registers the Ocelle element it renders,
  so production needs no other import (research R6); compose both in
  `packages/mission-shell/src/ui/MissionShell.svelte` in the `top-bar-actions` and `sidebar-section` slots.
  Prerequisites: T020, T021.
  Modifies: `packages/mission-shell/src/ui/MissionShell.svelte`, `packages/mission-shell/src/ui/SettingsAction.svelte`,
  `packages/mission-shell/src/ui/SettingsSidebar.svelte`.
- [X] T024 [P] [US1] [US6] Stories SET-S-20 to SET-S-25 in `packages/mission-shell/src/stories/settings.stories.ts`
  (title `Shell/Settings`, each tagged with its id, width tags, light variants by a story-level decorator; research
  R14; `contracts/shell-options.md` § Shell stories). Create `scripts/settings-story-catalogue.test.mjs` (each id on
  exactly one story, exact count per title) and add it to `test:scripts` in `package.json`.
  Prerequisites: T022.
  Adds: `packages/mission-shell/src/stories/settings.stories.ts`, `scripts/settings-story-catalogue.test.mjs`.
  Modifies: `package.json`.
- [X] T025 Verify and record: the quickstart CI-gated checks green; the supplementary run of quickstart's
  mission-shell `unit` command (T023 files) and its output; the "not run" list with its reason (frame tiers, one
  sidebar region and no horizontal scroll at 1280, 900 and 390 CSS pixels for SC-007; flyout toggle and drawer
  Escape for US1 AS5 and US6 AS2–AS3; focus restore through the mounted shell for US1 AS1 and AS6; the PropsHost
  Settings-action case; story review and visual baselines); the 11 `shell-*` baselines knowingly invalidated
  (research R14), also named in the commit message; the SC-008 diff with the real base sha. Send the "not run" list
  to the orchestrator for #14's re-run list (the lane cannot write to GitHub; `handoff-14.md` already holds it). The
  "not run" list also names the frame tests of the settings flyout toggle and `focusContent()`, not written here
  (`handoff-14.md` §§ B and C). Record for #14's migration that the
  settings flyout toggle is an `ocelle-button` inside a frame whose other controls are `sk-button` (research R6).
  Commit, signed off.
  Prerequisites: T022, T024.
  Modifies: `specs/029-shell-settings-tools/reviews/phase-2/evidence.md`.

## Phase 3: External tools session

**Goal**: the settings session serves the External tools section: entry and re-entry reads through 030's guarded
entry points, the view state, visit reset and project change, newest-issued inventory, decode first, refusals
without host calls, one device patch at a time, the shell's Apply check, stale and after-visit answers settled
silently, failures placed by code, and announcements as data (US2 AS3/AS8, US4 session, US5 AS2; FR-018 shell
check, FR-020–FR-024, FR-026, FR-035, FR-036, FR-038 placement, FR-040, FR-041 session; SC-004 shell, SC-005
session cases, SC-006 data, SC-009 placement).

**Independent test**: the three new logic tests and the two extended ones pass in `test:logic`.

**Test-first**: yes. Scaffold T052, then red evidence: `settings-tools-session`, `settings-tools-intents`,
`settings-tools-stale` and the new cases of `settings-composition` and `settings-module-graph` fail on their
assertions.

**Touches**: `packages/mission-shell/src/settings/external-tools.ts`, `packages/mission-shell/src/settings/subjects.ts`,
`packages/mission-shell/src/settings/session.ts`, `packages/mission-shell/src/controller/settings-port.ts`,
`packages/mission-shell/src/controller/shell-controller.ts`, `packages/mission-shell/src/controller/snapshot.ts`,
`packages/mission-ui/src/logic/external-tools-types.ts`, `specs/029-shell-settings-tools/reviews/phase-3/evidence.md`,
and the test files below. `packages/mission-shell/src/client/settings-controllable.ts` is complete from phase 1 (T012)
and is not touched.

### Tests (red) for Phase 3

- [X] T026 Run `.specify/extensions/story/scripts/base.sh 3` before any change.
  Prerequisites: phase 2 complete.
  Adds: `specs/029-shell-settings-tools/reviews/phase-3/base.sha` (by `base.sh`).
- [X] T052 Scaffold commit (signatures only, no test file, no behaviour; tasks header "Story tooling rules"): create
  `packages/mission-ui/src/logic/external-tools-types.ts` (types only: the nine types of `data-model.md` "Where types
  live"), `packages/mission-shell/src/settings/subjects.ts` and `packages/mission-shell/src/settings/external-tools.ts`
  (their exports, no behaviour), and add the phase 3 members (`enterTools`, `leaveTools`, `projectChanged`, `intent`,
  `decodeDiagnostics`, `toolsView`) to `packages/mission-shell/src/controller/settings-port.ts` with inert
  implementations in `packages/mission-shell/src/settings/session.ts`. In `settings-port.ts` the signatures take
  030's vocabulary types (`IntentName` for `intent`'s `name`) only with `import type` from the mission-ui root
  `@moes-media/mission-ui` and the view types from `@moes-media/mission-ui/src/logic/external-tools-types`; never the
  deep contract path, and no text 030's guard scans for (tasks header "030 guard"). Every pre-existing test passes,
  030's `test/logic/settings-surface.test.ts` included, unchanged. Commit,
  signed off: `chore(029-shell-settings-tools): phase 3 scaffold`; run
  `.specify/extensions/story/scripts/scaffold.sh 3` and check `"recorded":true`. Tests import
  `external-tools-types.ts` as `../../../mission-ui/src/logic/external-tools-types` (relative specifier).
  Prerequisites: T026.
  Adds: `packages/mission-ui/src/logic/external-tools-types.ts`, `packages/mission-shell/src/settings/subjects.ts`,
  `packages/mission-shell/src/settings/external-tools.ts`,
  `specs/029-shell-settings-tools/reviews/phase-3/scaffold.sha` (by `scaffold.sh`).
  Modifies: `packages/mission-shell/src/controller/settings-port.ts`, `packages/mission-shell/src/settings/session.ts`.
- [X] T027 [P] [US3] [US5] Create `packages/mission-shell/test/logic/settings-tools-session.test.ts`: entry and
  re-entry reads, `status` transitions, visit reset on `enterTools`, `projectChanged` clearing accepted tests,
  project-bound pending and `rescanPending`, newest-issued inventory (FR-036), `expandTool`/`expandSeq`,
  announcements capped at 16 and emptied on entry, `test-not-available` and `test-automatic` carrying the test
  answer's `observation` and no label, `diagnosticsLink` (`data-model.md` `ExternalToolsView.status`,
  `.inventory`, `.saved`, `.notice`, `.expandTool`, `.expandSeq`, `.rescanPending`, `.announcements`,
  `.diagnosticsLink`; session transitions).
  Prerequisites: T052.
  Adds: `packages/mission-shell/test/logic/settings-tools-session.test.ts`.
- [X] T028 [P] [US4] Create `packages/mission-shell/test/logic/settings-tools-intents.test.ts`: decode first with
  `decodeIntentPayload`; a relative test candidate → `invalid-value` (test) on the row with no host call; other
  undecodable details refused silently; capability and `offerAction` refusals with no host call and nothing shown
  (including OQ-1); repeats of a pending request; one device patch at a time (`patchPending`); the shell's Apply
  check against the accepted test of the exact candidate (`data-model.md` `RowState.pending`,
  `RowState.pendingCandidate`, `RowState.test`, `RowState.failure`, `RowState.applied`, `RowState.resetToAutomatic`,
  `ExternalToolsView.patchPending`; FR-020, FR-024, FR-040).
  Prerequisites: T052.
  Adds: `packages/mission-shell/test/logic/settings-tools-intents.test.ts`.
- [X] T029 [P] [US4] Create `packages/mission-shell/test/logic/settings-tools-stale.test.ts`: late, superseded and
  after-visit answers settled silently through `createLateResults` and the subjects of `src/settings/subjects.ts`;
  the SC-005 session cases (stale A answer; test pending; test failed or not `available`; patch pending; A to B with
  a newer test issued); `browsed` sequencing (`data-model.md` `RowState.browsed`).
  Prerequisites: T052.
  Adds: `packages/mission-shell/test/logic/settings-tools-stale.test.ts`.
- [X] T030 [US3] Extend `packages/mission-shell/test/logic/settings-composition.test.ts` (one External tools entry
  read on the fixture host; project change) and `packages/mission-shell/test/logic/settings-module-graph.test.ts`
  (the new modules; `src/logic/external-tools-types.ts` reached type-only by its deep path).
  Prerequisites: T052.
  Modifies: both files.
- [X] T031 Commit T027–T030 alone, signed off: `test(029-shell-settings-tools): phase 3 red — external tools
  session`. Run `.specify/extensions/story/scripts/red.sh 3 phase`; check `"red":true` and `"recorded":true`.
  Prerequisites: T027–T030.
  Adds: `specs/029-shell-settings-tools/reviews/phase-3/red-commits`, `red-phase.log` (by `red.sh`).

### Implementation for Phase 3

- [X] T032 [US3] [US4] Complete `packages/mission-ui/src/logic/external-tools-types.ts`, scaffolded by T052 (the screen's property types,
  all nine of `data-model.md` "Where types live": `ExternalToolsView`, `RowState`, `TestCandidate`, `TestOutcome`,
  `RowFailure`, `ScreenNotice`, `Announcement`, `AnnouncementKey`, `SavedLocations`; `data-model.md`
  `ExternalToolsView` and `RowState` fields), imported by the shell type-only by its deep path, never the root.
  Prerequisites: T031.
  Modifies: `packages/mission-ui/src/logic/external-tools-types.ts`.
- [X] T033 [US3] [US4] [US5] Implement, over T052's scaffold, `packages/mission-shell/src/settings/subjects.ts` and
  `packages/mission-shell/src/settings/external-tools.ts` (session transitions of `data-model.md`; decode first;
  refusals; newest-issued inventory; one device patch; the Apply check; failure placement per SC-009; announcements
  as data); extend `packages/mission-shell/src/settings/session.ts` and the port in
  `packages/mission-shell/src/controller/settings-port.ts` with `enterTools`, `leaveTools`, `projectChanged`,
  `intent`, `decodeDiagnostics`, `toolsView` (`data-model.md` `SettingsPort`). In `settings-port.ts`, `intent`'s
  `name` is typed `IntentName` by `import type` from the mission-ui root `@moes-media/mission-ui` and the view types
  come from `@moes-media/mission-ui/src/logic/external-tools-types`; the file never writes the deep contract path and
  contains no text 030's guard scans for (tasks header "030 guard"); 030's `test/logic/settings-surface.test.ts`
  passes unchanged.
  Prerequisites: T032.
  Modifies: `packages/mission-shell/src/settings/subjects.ts`, `packages/mission-shell/src/settings/external-tools.ts`,
  `packages/mission-shell/src/settings/session.ts`, `packages/mission-shell/src/controller/settings-port.ts`.
- [X] T034 [US3] Extend `packages/mission-shell/src/controller/shell-controller.ts` (enter and leave the tools
  visit on route changes; `projectChanged` on `setClient` with a new `projectId`) and
  `packages/mission-shell/src/controller/snapshot.ts` (`settings.tools` when the destination is `settings/tools`;
  `data-model.md` controller settings state `tools`).
  Prerequisites: T033.
  Modifies: both files.
- [X] T035 Verify and record: the quickstart CI-gated checks green; the SC-008 diff with the real base sha; no
  supplementary or "not run" items for this phase beyond those already listed. Commit, signed off.
  Prerequisites: T034.
  Adds: `specs/029-shell-settings-tools/reviews/phase-3/evidence.md`.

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

**Test-first**: yes. Scaffold T053, then red evidence: `external-tools-row`, `external-tools-copy`,
`settings-intent-table`, `external-tools-manifest` and the extended `settings-module-graph` fail on their assertions.
`scripts/check-manifest.test.mjs` fails on the `studio-x` plant through T053's side-effect-free
`scripts/manifest-rules.mjs` (research R12), and the five supplementary element files (T046, in
`packages/mission-shell/test/shell/`) fail when run focused, as additional red (not recorded by `red.sh`; recorded in
the evidence); against the scaffold they also carry svelte-check diagnostics (tasks header).

**Touches**: `packages/mission-ui/src/logic/external-tools-row.ts`, `packages/mission-ui/src/logic/external-tools-copy.ts`,
`packages/mission-ui/src/elements/studio-external-tools-screen/studio-external-tools-screen.ts`,
`packages/mission-ui/src/elements/studio-external-tools-screen/fixtures.ts`,
`packages/mission-ui/src/elements/studio-external-tools-screen/studio-external-tools-screen.stories.ts`,
`packages/mission-ui/src/index.ts`, `packages/mission-ui/custom-elements.json`, `packages/mission-ui/CHANGELOG.md`,
`packages/mission-shell/src/generated/elements.d.ts`, `packages/mission-shell/src/intents/table.ts`,
`packages/mission-shell/src/controller/shell-controller.ts`, `packages/mission-shell/src/ui/MissionShell.svelte`,
`packages/mission-shell/src/stories/settings.stories.ts`, `scripts/manifest-rules.mjs` (new in T053, changed in
T044), `scripts/check-manifest.mjs` (uses the rules module, T053), `scripts/check-manifest.test.mjs`, `scripts/settings-story-catalogue.test.mjs`, `package.json` (`test:scripts`, in
T044, not in the red commit), `eslint.data-driven.config.mjs` (only if T001 found 030's selectors flag the intent literals),
`packages/mission-shell/test/shell/studio-external-tools-screen.render.test.ts`,
`packages/mission-shell/test/shell/studio-external-tools-screen.states.test.ts`,
`packages/mission-shell/test/shell/studio-external-tools-screen.editing.test.ts`,
`packages/mission-shell/test/shell/studio-external-tools-screen.a11y.test.ts`,
`packages/mission-shell/test/shell/studio-external-tools-screen.events.test.ts`,
`packages/mission-shell/test/logic/external-tools-row.test.ts`,
`packages/mission-shell/test/logic/external-tools-copy.test.ts`,
`packages/mission-shell/test/logic/settings-intent-table.test.ts`,
`packages/mission-shell/test/logic/external-tools-manifest.test.ts`,
`packages/mission-shell/test/logic/settings-module-graph.test.ts`,
`specs/029-shell-settings-tools/reviews/phase-4/evidence.md`.

### Tests (red) for Phase 4

- [ ] T036 Run `.specify/extensions/story/scripts/base.sh 4` before any change.
  Prerequisites: phase 3 complete.
  Adds: `specs/029-shell-settings-tools/reviews/phase-4/base.sha` (by `base.sh`).
- [ ] T053 Scaffold commit (signatures only for the new feature modules, plus the behaviour-preserving extraction of
  the manifest rules, research R12; no test file, no behaviour change; tasks header "Story tooling rules"): create
  `packages/mission-ui/src/logic/external-tools-row.ts` and `packages/mission-ui/src/logic/external-tools-copy.ts`
  (their exports with signatures, no behaviour);
  `packages/mission-ui/src/elements/studio-external-tools-screen/studio-external-tools-screen.ts` (the element class
  `StudioExternalToolsScreen`, exported and registered under `studio-external-tools-screen`, rendering nothing, with no public properties, no Ocelle
  registration imports and no events, so T046's files are red on the scaffold by svelte-check diagnostics); and
  `packages/mission-ui/src/elements/studio-external-tools-screen/fixtures.ts` (the element-local fixtures: data only,
  typed by `external-tools-types.ts`, which T046 imports). Create `scripts/manifest-rules.mjs`, the seam T040's
  `scripts/check-manifest.test.mjs` imports (research R12 "Manifest gate"; analysis U3): it exports the gate's two
  event rules as pure functions, `eventPrefixProblem(elementName, eventName)` (a problem string, or `null` when the
  name is allowed) and `scanDispatches(file, sourceText)` (returns `{ names, problems }`: the literal
  `CustomEvent` names found with their `file:line`, and the literal-dispatch problems), with no top-level side effects
  (no file or process access, no module-level state, no `process.exit`; it may import `typescript`). This is an
  extraction of the rules `scripts/check-manifest.mjs` has today, with today's behaviour (`sk-` only, the same
  dispatch rules and messages), not new behaviour: change `scripts/check-manifest.mjs` to call these two functions
  instead of its inline prefix check and `scanSource`, keeping its regeneration, drift check, file listing, failure
  list and exit code, so `pnpm manifest:check` passes on the scaffold. Do not export the element from
  `packages/mission-ui/src/index.ts` yet. If `pnpm manifest:check` needs it, regenerate
  `packages/mission-ui/custom-elements.json` and `packages/mission-shell/src/generated/elements.d.ts` in this commit.
  Every pre-existing test passes. Commit, signed off: `chore(029-shell-settings-tools): phase 4 scaffold`; run
  `.specify/extensions/story/scripts/scaffold.sh 4` and check `"recorded":true`.
  Prerequisites: T036.
  Adds: `packages/mission-ui/src/logic/external-tools-row.ts`, `packages/mission-ui/src/logic/external-tools-copy.ts`,
  `packages/mission-ui/src/elements/studio-external-tools-screen/studio-external-tools-screen.ts`,
  `packages/mission-ui/src/elements/studio-external-tools-screen/fixtures.ts`, `scripts/manifest-rules.mjs`,
  `specs/029-shell-settings-tools/reviews/phase-4/scaffold.sha` (by `scaffold.sh`).
  Modifies: `scripts/check-manifest.mjs` (uses `scripts/manifest-rules.mjs`, behaviour unchanged); only if
  `manifest:check` needs it, `packages/mission-ui/custom-elements.json`,
  `packages/mission-shell/src/generated/elements.d.ts`.
- [ ] T037 [P] [US3] [US4] Create `packages/mission-shell/test/logic/external-tools-row.test.ts` importing
  `packages/mission-ui/src/logic/external-tools-row.ts` by its file path as a relative specifier
  (`../../../mission-ui/src/logic/external-tools-row`; tasks header): mode seeding on first expansion, edits
  bumping `revision`, the Test and Apply gates (`testedOk` only for an `available` observation of the current draft
  at the current revision), the browse rule, applied and reset reactions, `expandSeq` handling, busy versus
  disabled, focus after results, controls offered by `offerAction`; the SC-005 element cases (any edit, edit back to
  A, empty draft, mode switch); `intentDetail(action, tool, mode, draft)` returning the exact payload of every row of
  `contracts/external-tools-screen.md` § Events for each tool (test automatic and custom with the draft as typed,
  browse, apply and reset with scope `device` and the `tools.<tool>.customLocation` path, rescan, open-diagnostics),
  compared with values built from 030's constants (FR-019, FR-028); a draft with a space and a non-ASCII character
  (for example `/opt/Tool Kit/bïn/git`) is carried unchanged, as one value, in the test and apply payloads (spec Edge
  Cases) (`data-model.md` element-internal row state
  `expanded`, `mode`, `draft`, `revision`,
  `testIssuedAt`, `browseIssuedAt`, `lastBrowsedSeq`, `lastApplied`, `lastReset`, `lastExpandSeq`, `lastSpokenSeq`,
  `testedOk`).
  Prerequisites: T053.
  Adds: `packages/mission-shell/test/logic/external-tools-row.test.ts`.
- [ ] T038 [P] [US3] [US4] Create `packages/mission-shell/test/logic/external-tools-copy.test.ts`, importing
  `packages/mission-ui/src/logic/external-tools-copy.ts` as `../../../mission-ui/src/logic/external-tools-copy`
  (relative specifier; tasks header): every failure
  code × request kind, every copy key of `data-model.md` § Copy; `statusKey` for each row of the status-key table of
  `contracts/external-tools-screen.md` § Copy (`permission-denied` over availability, `unavailable-required` versus
  `unavailable-optional`, `incompatible`, `pending`, `untested`, `available`) and seven distinct labels; the
  viewing-impact text for each 030 `viewingImpact` value (`none` "Viewing not affected.", `unknown`, and `reduced` and
  `blocked` with each cause), with the degraded fixture's missing required service, incompatible CLI and missing
  optional CLI giving three distinct labels and three distinct impact texts (US3 AS2); the files-only sentence on a
  Spec Kit CLI row with impact `reduced` or `blocked` and on no other row (FR-016); the announcement status label taken
  from its `observation`; each cause starting in lower case after its lead; what is never shown (SC-009 text). The
  presentation copy of `contracts/external-tools-screen.md` § Copy (FR-014, FR-015, FR-018, FR-035): a label for
  each scan state (`never`, `running`, `partial`, `complete`), four distinct labels; the last-completed-scan text
  with and without `lastCompletedScanAt`; the three totals labels over 030's `inventoryTotals`; the scope statement;
  the saved-location text for a string, for `null` and for `'unknown'`; the loading and empty-state texts, the
  loading text equal to no scan-state label (loading does not look like a scan state).
  Prerequisites: T053.
  Adds: `packages/mission-shell/test/logic/external-tools-copy.test.ts`.
- [ ] T039 [P] [US3] [US4] Create `packages/mission-shell/test/logic/settings-intent-table.test.ts`: the four
  External tools intents forward to `settingsIntent`, `studio-open-diagnostics` to `openDiagnostics` (pushes
  `settings/diagnostics[/<tool>]` only when the detail decodes and Diagnostics is offered), no entry for
  `studio-open-setup-guidance`, keys `satisfies` 030's intent-name type (`data-model.md` intent commands
  `settingsIntent`, `openDiagnostics`).
  Prerequisites: T053.
  Adds: `packages/mission-shell/test/logic/settings-intent-table.test.ts`.
- [ ] T040 [P] [US3] Create `packages/mission-shell/test/logic/external-tools-manifest.test.ts`: the element's
  events in `packages/mission-ui/custom-elements.json` equal 030's constants for the five fired intents and omit
  `studio-open-setup-guidance` (research R12). Extend `packages/mission-shell/test/logic/settings-module-graph.test.ts`
  to the mission-ui logic modules. Create `scripts/check-manifest.test.mjs`, which imports `eventPrefixProblem` and
  `scanDispatches` from T053's rules module by the relative specifier `./manifest-rules.mjs` and never imports
  `scripts/check-manifest.mjs` (importing it runs the whole gate and exits the process). Its plants are in-memory
  inputs, never files written into `packages/`: an element event `studio-x` is allowed (`eventPrefixProblem` returns
  `null`; passes after T044), an event `other-x` is refused (returns a problem), and a source text whose
  `dispatchEvent` uses a non-literal `CustomEvent` name gives a `scanDispatches` problem; a literal
  `new CustomEvent('studio-x')` passed to `dispatchEvent` is a positive control (name found, no problem). On the
  scaffold the `studio-x` case fails on its assertion (exit 1); on the phase base the missing relative module is
  module-not-found alone, which FR-018 accepts (analysis U3). Do not change `package.json` here: it is not in the story configuration's
  `test_pathspec`, so it would make T041's red commit not tests-only (`red.sh` would record nothing). The story
  tooling's `node` suite runs every `*.test.mjs`, so the new file is red evidence without being listed; T044 adds it
  to `test:scripts`.
  Prerequisites: T053.
  Adds: `packages/mission-shell/test/logic/external-tools-manifest.test.ts`, `scripts/check-manifest.test.mjs`.
  Modifies: `packages/mission-shell/test/logic/settings-module-graph.test.ts`.
- [ ] T046 [P] [US3] [US4] [US5] Supplementary browser tests (not red evidence), written before the implementation,
  in mission-shell (story-runner amendment, operator option b: the story tooling runs no `packages/mission-ui/test/`
  file, so these are svelte-check-only for it, type-checked in CI by mission-shell's `typecheck` and run focused in
  mission-shell's `unit` project; research R9 "Placement of the element's browser tests in mission-shell"):
  `packages/mission-shell/test/shell/studio-external-tools-screen.render.test.ts`,
  `packages/mission-shell/test/shell/studio-external-tools-screen.states.test.ts`,
  `packages/mission-shell/test/shell/studio-external-tools-screen.editing.test.ts`,
  `packages/mission-shell/test/shell/studio-external-tools-screen.a11y.test.ts`,
  `packages/mission-shell/test/shell/studio-external-tools-screen.events.test.ts` (rows and totals, status labels and
  impact text; in the states file the scan states `never`, `running` and `partial` each with its scan-state label,
  the last completed scan, the loading text and the saved value `unknown`; in the editing file a draft with a space
  and a non-ASCII character shown unchanged; keyboard, payloads, the document-level event list with a positive
  control, the disclosure `click()` case, typing without blur, busy focus, live-region counts including two identical
  results, the tested state, light and dark). The a11y file also tabs through the dashboard (read-only) presentation
  and asserts 0 focusable mutating or probing controls (US5 AS1, SC-004 element part). Imports: each file loads the
  element module and its fixtures by relative specifiers
  (`../../../mission-ui/src/elements/studio-external-tools-screen/studio-external-tools-screen` and
  `../../../mission-ui/src/elements/studio-external-tools-screen/fixtures`) and the property types with `import type`
  from `../../../mission-ui/src/logic/external-tools-types`; never the mission-ui root, never the bare
  `@moes-media/mission-ui/src/...` form, never `lit` (mission-shell has no `lit` dependency; create the element with
  `document.createElement`, set its typed properties and await `updateComplete`). Each file types the created
  element with the class it imports from the element module
  (`document.createElement('studio-external-tools-screen') as StudioExternalToolsScreen`), never through
  `HTMLElementTagNameMap` or as a plain `HTMLElement`: on the phase base the missing import makes the class `any`, so
  the file's only diagnostic is the missing module (TS2307, module-not-found alone, as FR-018 requires), and on the
  scaffold the undeclared properties give a test-located diagnostic (TS2339). Each file sets the element's typed
  properties, which T053's scaffold does not declare, so it is red on the scaffold by svelte-check. The Ocelle tokens
  come from `packages/mission-shell/test/setup/browser.ts` (T023), so the files import no stylesheet. The files do not
  import `@ocelle/elements` themselves: the render file imports only the element module and asserts that
  `customElements.get` is defined for each of the twelve tags of research R7's Decision (`ocelle-disclosure`,
  `ocelle-status-indicator`, `ocelle-pill-tag`, `ocelle-facts`, `ocelle-fact`, `ocelle-segmented-choice`,
  `ocelle-form-input`, `ocelle-button`, `ocelle-notice`, `ocelle-metric`, `ocelle-empty-state`, `ocelle-link`), so
  the element's own registration imports are what is tested (T043). No file in `packages/mission-ui/test/` is added.
  Prerequisites: T053.
  Adds: `packages/mission-shell/test/shell/studio-external-tools-screen.render.test.ts`,
  `packages/mission-shell/test/shell/studio-external-tools-screen.states.test.ts`,
  `packages/mission-shell/test/shell/studio-external-tools-screen.editing.test.ts`,
  `packages/mission-shell/test/shell/studio-external-tools-screen.a11y.test.ts`,
  `packages/mission-shell/test/shell/studio-external-tools-screen.events.test.ts`.
- [ ] T041 Commit T037–T040 and T046 alone, signed off: `test(029-shell-settings-tools): phase 4 red — external tools
  screen and wiring`. Run `.specify/extensions/story/scripts/red.sh 4 phase`; check `"red":true` and
  `"recorded":true` (the commit changes only `test_pathspec` files: no `package.json`, T040);
  check that `red-phase.log` shows `scripts/check-manifest.test.mjs` failing on the `studio-x` plant in the `node`
  suite; record the failing output of quickstart's
  phase 4 mission-shell `unit` command on T046's files in the evidence, as additional red. The commit changes no file
  in `packages/mission-ui/test/`.
  Prerequisites: T037–T040, T046.
  Adds: `specs/029-shell-settings-tools/reviews/phase-4/red-commits`, `red-phase.log` (by `red.sh`),
  `specs/029-shell-settings-tools/reviews/phase-4/evidence.md`.

### Implementation for Phase 4

- [ ] T042 [US3] [US4] Implement, over T053's scaffold, `packages/mission-ui/src/logic/external-tools-row.ts` and
  `packages/mission-ui/src/logic/external-tools-copy.ts` (pure; rules and copy of `contracts/external-tools-screen.md`
  and `data-model.md` element-internal row state and § Copy): the row model includes `intentDetail`; the copy table
  includes `statusKey` and its labels, `impactText` over 030's `viewingImpact` with the causes, the Spec Kit CLI
  files-only sentence, and the presentation copy (scan-state labels, last completed scan, totals labels, scope
  statement, saved-location texts, loading and empty-state texts).
  Prerequisites: T041.
  Modifies: both files.
- [ ] T043 [US3] [US4] [US5] Implement, over T053's scaffold, the element
  `packages/mission-ui/src/elements/studio-external-tools-screen/studio-external-tools-screen.ts` on Ocelle elements
  (`contracts/external-tools-screen.md`); the module imports, for registration, the exact `@ocelle/elements` export
  of each `ocelle-*` element it renders (for example `@ocelle/elements/ocelle-button.js`) and no other, never the
  package root; properties typed by `src/logic/external-tools-types.ts`; at most one
  expanded row; mode and draft as element state following the native `input` event; disclosure toggles drive
  `expanded`; `ocelle-*` events contained; the five intents dispatched with literal names and the detail returned by
  `intentDetail`, never built at the dispatch site; status labels, impact text and the presentation copy (scan state,
  last completed scan, totals, scope statement before Apply, saved location, loading and empty texts) from the copy
  table; `busy` for own pending
  requests; one polite live region speaking announcements by `seq`; read-only on the dashboard (US5). Complete
  `packages/mission-ui/src/elements/studio-external-tools-screen/fixtures.ts` (T053) if the stories need more, export
  the element and the nine
  property types of `packages/mission-ui/src/logic/external-tools-types.ts` (T032) from
  `packages/mission-ui/src/index.ts` (for `scripts/typings.mjs`), regenerate `packages/mission-ui/custom-elements.json`, add the entry to
  `packages/mission-ui/CHANGELOG.md`.
  Prerequisites: T042.
  Modifies: `packages/mission-ui/src/elements/studio-external-tools-screen/studio-external-tools-screen.ts`,
  `packages/mission-ui/src/elements/studio-external-tools-screen/fixtures.ts`, `packages/mission-ui/src/index.ts`,
  `packages/mission-ui/custom-elements.json`, `packages/mission-ui/CHANGELOG.md`.
- [ ] T044 [US3] [US4] Accept the `studio-` prefix beside `sk-` in `eventPrefixProblem` of `scripts/manifest-rules.mjs`
  (T053), keeping the literal-name rule in `scanDispatches`, so `scripts/manifest-rules.mjs` and through it
  `scripts/check-manifest.mjs` accept `studio-` (change `scripts/check-manifest.mjs` itself only if its message or
  wiring needs it), and add `scripts/check-manifest.test.mjs` (T040) to `test:scripts` in `package.json`. Regenerate `packages/mission-shell/src/generated/elements.d.ts`; add the table entries to
  `packages/mission-shell/src/intents/table.ts` (`satisfies` 030's intent-name type) and give `HostingTag`, declared
  in that file, the element's tag; add `settingsIntent` and `openDiagnostics` to
  `packages/mission-shell/src/controller/shell-controller.ts`; render the
  element for `settings/tools` in `packages/mission-shell/src/ui/MissionShell.svelte` from `settings.tools`. If T001
  found 030's data-driven selectors flag the element file or `table.ts`, add a narrow allow-list entry for exactly
  those files to `eslint.data-driven.config.mjs` and record it.
  Prerequisites: T043.
  Modifies: `scripts/manifest-rules.mjs`, `scripts/check-manifest.mjs` (only if needed), `package.json`,
  `packages/mission-shell/src/generated/elements.d.ts`,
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
- [ ] T047 Verify and record: the quickstart CI-gated checks green; the supplementary run of quickstart's phase 4
  mission-shell `unit` command (T046's files) and its output; the "not run" list with its reason (mounted-shell External tools flows,
  story review, SC-004 measured in the dashboard stories (0 focusable mutating or probing controls), visual
  baselines); the SC-008 diff with the real base sha; the data-driven allow-list decision of T044. Write a
  "Pull request: exceptions" paragraph to the phase evidence that repeats plan.md's Complexity Tracking row (scope
  T009 and T021 with no test in this mission, rationale, approval by the tasks-gate rows of `approvals.md` with their
  operator id, option c and its amendment to option b, sunset #14 running `handoff-14.md`), for the pull request
  description (constitution Governance). Send the "not run" list and that paragraph to the orchestrator, and remind
  it that `handoff-14.md` is to be posted on #14 if it has not been (the lane cannot write to GitHub). Commit, signed
  off.
  Prerequisites: T044, T045.
  Modifies: `specs/029-shell-settings-tools/reviews/phase-4/evidence.md`.

## Dependencies and order

- T000 → phase 1 → phase 2 → phase 3 → phase 4, strictly (`base.sh` refuses a phase while the previous one is
  incomplete). Phase 4 regenerates the typings together with the intent table, `HostingTag` and the forwarding
  commands, so svelte-check's intent coverage holds on every phase commit; until phase 4 the External tools section
  renders the in-development placeholder.
- Within a phase: base → scaffold and `scaffold.sh` (T050, T051, T052, T053) → red tests ([P] among themselves; with
  phase 2's T023 and phase 4's T046, which are written before the implementation and committed in the red commit but
  not recorded by `red.sh`) → red commit and `red.sh` → implementation → verify.
- T048 and T049 are removed (story-runner amendment, operator option b): their frame tests are `handoff-14.md`, for
  #14. Their IDs are not reused. The scaffolds T050 to T053 have the next free numbers, so no other ID changed.
- Story coverage: US1 and US2 in phases 1–2 (US6 in phase 2); US3, US4 and US5 in phases 3–4. US1/US2 (P1) are the
  MVP increment after phase 1 (routes, return, offer with placeholders); phase 2 completes the visible entry point.

## Parallel examples

- Phase 1: T002, T003, T004, T005, T006 together (five new files) after T050; T011 and T012 after T010 touch different files
  but T011's tests need T012's session for composition, so run them in sequence when in doubt.
- Phase 2: T016–T018 and T023 together after T051; T020 and T021 together.
- Phase 3: T027–T029 together after T052.
- Phase 4: T037–T040 and T046 together after T053; T044 and T045 after T043.
