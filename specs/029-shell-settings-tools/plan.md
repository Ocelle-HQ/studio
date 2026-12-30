# Implementation Plan: Settings navigation and the External tools screen

**Branch**: `claude/029-shell-settings-tools` | **Date**: 2026-12-30 | **Spec**: [spec.md](spec.md) (approved, gate
`9ceac516`)

**Input**: Feature specification from `specs/029-shell-settings-tools/spec.md`, spec check 3 with the operator's
answer SPEC-3-01 = (b), and mission 030's design at `0fc34d08` (plan approved, OQ-1 = yes), read with `git show`.

## Summary

Add Settings to the Studio shell as one more destination of the existing router (#77) and build the External tools
screen (#78), for both hosts, against 030's fixture host. The route grammar gains `/settings/<section>[/<tool>]`
(`core/routes.ts`). A new pure **settings session** (`src/settings/`) owns everything that needs 030's runtime surface:
capability resolution, the section offer, the External tools reads, the mapping of the screen's 030 intents to 030's
guarded entry points, the late-result helper and this mission's own stale checks. The controller reaches it through an
injected, type-only `SettingsPort`, so `core/`, `controller/` and `intents/` keep their layering. The frame stays
today's `sk-mission-shell`, with one additive layout value `settings`; the shell composes the settings sidebar and the
pressed-toggle Settings action from Ocelle elements. The External tools screen is one new Lit element,
`studio-external-tools-screen`, built from Ocelle primitives, data in and 030 intents out. No contract field, intent,
capability, failure code or `ShellHost` member is added.

## Technical Context

**Language/Version**: TypeScript 5 (strict), Svelte 5 (shell view), Lit 3 (mission-ui elements).

**Primary Dependencies**: mission 030's surface (`@moes-media/mission-shell/shell` settings entry points and
`createLateResults`; `@moes-media/mission-ui` settings vocabulary, constants and rules; `@moes-media/mission-shell/testing`
settings fixtures and fixture host); vendored Ocelle elements (`@ocelle/elements` at ca11119, `vendor/ocelle/`).

**Storage**: none (no persistence, #75).

**Testing**: Vitest. Node `logic` project of mission-shell (CI "Gate: mission-shell"); browser `unit` projects of
mission-shell and mission-ui (Playwright Chromium; dormant in CI, run focused per phase and recorded, research R9).

**Target Platform**: the desktop webview and the dashboard browser client, through the shared shell; Storybook for
stories.

**Project Type**: monorepo packages (`packages/mission-shell`, `packages/mission-ui`); no app or crate changes.

**Performance Goals**: no new budget; settings navigation adds no host read outside Settings.

**Constraints**: no I/O in packages (`lint:no-io`); settings literals only from mission-ui `contract/settings/`
(`lint:data-driven`); shell layering (`eslint.config.mjs` 476-500); no new CI job ("keep CI lean"); no contract
additions (FR-030).

**Scale/Scope**: 6 settings sections (1 real screen, 5 placeholders), 4 tools, 6 intents consumed.

## Constitution Check

*Gate before Phase 0 and re-checked after Phase 1 design: PASS.*

| Principle | How this plan meets it |
|---|---|
| I. Screens perform no I/O | `studio-external-tools-screen` takes data and view state as properties and emits only 030 intents; the settings session calls hosts only through 030's guarded entry points via the injected host; no timers, no storage. |
| II. Host and app boundaries | No change to `apps/*` or `crates/*`; no responsibility crosses the screen/shell/host/core boundary (the shell already owns routing and host calls). Not architectural. |
| III. Contract compatibility | Consumes 030 unchanged; SC-008 diff check; any needed addition stops the phase (re-triage). |
| IV. Accessibility, keyboard, visual | Keyboard and focus tests per FR-028; stories per view state; visual baselines reported "not run" while `visual` is dormant (R9). |
| V. Ocelle conventions | Every primitive is an Ocelle element (R6, R7); project CSS layout-only with tokens; no component gap found. |
| VI. Naming | New element `studio-external-tools-screen`; no new events (030's `studio-` intents). Existing `sk-*` names untouched (#6). |
| VII. Hygiene | Synthetic fixture data only; evidence redacted. |
| VIII. Test-first | Each phase: red commit (`red.sh`) then green; dormant browser checks recorded or reported "not run". |
| IX. Independent review | Phase reviews by `reviewer-renata`, Andy's receipts; operator gates. |
| X. Commits | DCO sign-off, conventional commits. |

## Project Structure

### Documentation (this feature)

```text
specs/029-shell-settings-tools/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── contracts/
│   ├── settings-routes.md          # shell route grammar (internal)
│   ├── external-tools-screen.md    # element properties and events
│   └── shell-options.md            # ShellOptions.settings, testing export
└── tasks.md                        # /speckit-tasks
```

### Source Code (repository root)

```text
packages/mission-shell/
├── package.json                        # + @ocelle/elements (workspace)
├── src/core/routes.ts                  # settings destination, grammar, LAYOUT.settings
├── src/controller/settings-port.ts     # NEW, types only
├── src/controller/shell-controller.ts  # settings navigation, return point, FR-033 wait, offer changes
├── src/controller/snapshot.ts          # ShellSnapshot.settings
├── src/intents/table.ts                # studio-external-tools-screen → session; HostingTag
├── src/settings/session.ts             # NEW: createSettingsSession(host, options) implements SettingsPort
├── src/settings/sections.ts            # NEW: section-to-capability table, offer
├── src/settings/subjects.ts            # NEW: late-result subject encoding
├── src/settings/external-tools.ts      # NEW: reads, intents → entry points, stale checks, announcements
├── src/client/settings-controllable.ts # NEW: controllable host wrapper (testing entry only)
├── src/testing.ts                      # + createControllableSettingsHost
├── src/ui/options.ts, mount.ts         # ShellOptions.settings; session creation
├── src/ui/MissionShell.svelte          # settings layout, action, sidebar, screen
├── src/ui/SettingsAction.svelte        # NEW: ocelle-button, aria-pressed
├── src/ui/SettingsSidebar.svelte       # NEW: ocelle-nav-item groups + back item
├── src/ui/SettingsPlaceholder.svelte   # NEW: in-development sections
├── src/ui/focus-return.ts              # NEW
├── src/stories/settings.stories.ts     # NEW
└── test/logic/settings-*.test.ts, test/shell/settings-*.test.ts, test/support/*
packages/mission-ui/
├── src/elements/sk-mission-shell/      # additive layout 'settings'
├── src/elements/studio-external-tools-screen/   # NEW element, parts, copy, stories
├── src/index.ts                        # register the element, export its types
├── custom-elements.json, ../mission-shell/src/generated/elements.d.ts   # regenerated
└── test/studio-external-tools-screen.*.test.ts, test/sk-mission-shell.settings.test.ts
eslint.config.mjs                       # boundary pattern **/settings-controllable
```

**Structure Decision**: two existing packages only. Logic that needs 030's runtime lives in `mission-shell/src/settings/`
(research R2); presentation lives in mission-ui elements and the shell's Svelte view.

## Design decisions

- **D1 Settings is a destination of the existing router** (FR-004): one `Destination` member, `LAYOUT.settings`, the
  existing `navigate` / `setRoute` / `routeChanged` paths; no second history (R3, `contracts/settings-routes.md`).
- **D2 Settings session behind a type-only port** (R2): `src/settings/session.ts` implements `SettingsPort`; the
  controller gets it through `ShellControllerOptions.settings`; Node tests use a fake port. With no `settings` port
  (older callers), the offer is empty: no Settings action, settings routes fall back (US2 AS5).
- **D3 Capability wait** (FR-033, R4): pending settings route, `loading` layout, no notification, one resolution.
- **D4 Return point split** (R5): destination and token in the controller; focus target in `src/ui/focus-return.ts`.
- **D5 Frame**: additive `settings` layout in `sk-mission-shell`; Ocelle sidebar composed by the shell in the
  `sidebar-section` slot; Settings action is an `ocelle-button` toggle in `top-bar-actions` (R6). Escape closes only the
  drawer or flyout (existing overlay behaviour).
- **D6 Screen element** (R7, `contracts/external-tools-screen.md`): mode, draft and expansion are element state; the
  element applies FR-017, FR-018's edit rule and FR-037; the shell repeats the Apply check it can make (R7, spec delta 3).
- **D7 Stale and pending rules** (R8): subjects from `subjects.ts`; inventory newest-issued-wins (FR-036); one device
  patch at a time (FR-040); browse applied only to an unedited Custom draft (SPEC-3-04); answers after the visit
  settled silently (SPEC-3-05).
- **D8 Decode first** (SPEC-3-01 = b): the session decodes every intent detail with 030's `decodeIntentPayload` before
  any capability check or host call; a test detail whose candidate location fails the absolute-location rule shows
  `invalid-value (test)` on the row; any other undecodable detail is refused silently.
- **D9 Refusals** (FR-024): the session checks the capability and `offerAction` before calling an entry point and
  shows nothing for a refusal; 030's entry point repeats the check (`capability-missing`, never shown).
- **D10 Diagnostics and setup guidance** (FR-016, FR-039): `studio-open-diagnostics` → push to
  `settings/diagnostics[/<tool>]` when offered, else nothing; `studio-open-setup-guidance` has a table entry that does
  nothing (so the coverage check holds) and the element never emits it.
- **D11 Where checks run** (R9): CI-gated Node logic tests carry the behaviour; browser tests run focused and are
  recorded; stories written; visual baselines "not run".
- **D12 Fixture host** (R10): 030's `createSettingsFixtureHost` plus `createControllableSettingsHost` in `./testing`.

## Phases

Each phase is test-first (red commit proven by `red.sh`, then green) and routes to `implementer-ivan` (no landed
specialist owns `packages/mission-*`; `docs/development-workflow.md` "Implementer routing").

| Phase | Requirements | Red evidence | Touches |
|---|---|---|---|
| 1. Settings routes and navigation | FR-001–FR-008, FR-031 (logic), FR-032, FR-033, FR-039 (navigation), SC-001, SC-002 (logic), SC-003 | `test/logic/settings-routes.test.ts`, `settings-navigation.test.ts`, `settings-offer.test.ts` fail | `core/routes.ts`, `controller/settings-port.ts`, `controller/shell-controller.ts`, `controller/snapshot.ts`, `settings/sections.ts`, `settings/session.ts` (offer part), `ui/options.ts` |
| 2. Settings frame, action and sidebar | FR-009–FR-012, FR-031 (UI), FR-034, US1 AS1/5/6, US6, SC-007 | `test/shell/settings-frame.test.ts`, `settings-focus.test.ts`, mission-ui `sk-mission-shell.settings.test.ts` fail | `sk-mission-shell/*` (layout `settings`), `custom-elements.json`, `ui/MissionShell.svelte`, `ui/SettingsAction.svelte`, `ui/SettingsSidebar.svelte`, `ui/SettingsPlaceholder.svelte`, `ui/focus-return.ts`, `ui/mount.ts`, `package.json`, `stories/settings.stories.ts` |
| 3. External tools screen element | FR-013–FR-019, FR-022 (rendering), FR-025, FR-027, FR-028, US3, US4 (element), US5 AS1/3, SC-004 (element), SC-006 | `test/studio-external-tools-screen.{render,states,editing,a11y,events}.test.ts` fail | `mission-ui/src/elements/studio-external-tools-screen/*`, `mission-ui/src/index.ts`, `custom-elements.json`, `mission-shell/src/generated/elements.d.ts` |
| 4. External tools in the shell | FR-020–FR-024, FR-026, FR-035–FR-041, US2 AS3/7/8, US4, US5 AS2, SC-004 (shell), SC-005, SC-008, SC-009 | `test/logic/settings-tools-session.test.ts`, `settings-tools-intents.test.ts`, `test/shell/settings-tools.test.ts` fail | `settings/external-tools.ts`, `settings/subjects.ts`, `settings/session.ts`, `intents/table.ts`, `client/settings-controllable.ts`, `testing.ts`, `eslint.config.mjs`, `ui/MissionShell.svelte`, `stories/settings.stories.ts` |

Phase 3 depends only on 030; phases 1 → 2 → 4 are ordered; phase 4 also needs phase 3.

## Spec deltas (applied by the plan squad's fix step; research R11)

1. SPEC-3-01 = (b), operator: decode first, `invalid-value (test)` row presentation, relative-draft edge case rewritten,
   SC-009 case added.
2. Notes SPEC-3-02 to 3-05 recorded as Assumptions (R11).
3. FR-018's shell check restated as the check the shell can make (R7).

## Risks

- **030 lands with differences** (fixture host options, OQ-1 check order, guard test form): each phase's first task
  reads the landed code; a needed contract addition stops the phase and returns to triage (FR-030).
- **Dormant browser gates**: focus, keyboard and tab-order evidence is local, not CI (R9). If the squad or operator
  wants CI coverage, a narrow CI job is an operator fork (not planned: "keep CI lean").
- **#14 rework**: the `settings` layout and the composed sidebar move onto `ocelle-app-shell` in #14, which holds
  #77's frame clauses and must re-run this mission's tests.
- **mission-ui's stale `@spec-kitty/*` imports**: the new element and its tests must not import them, or its tests
  cannot run while the gate is dormant.
- **Element-held draft**: the shell cannot observe edits (no new event), so the "any edit" Apply rule rests on element
  tests (dormant gate); the shell's candidate check is the CI-tested defence.

## Complexity Tracking

No constitution violations to justify.
