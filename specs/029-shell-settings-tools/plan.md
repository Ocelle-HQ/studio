# Implementation Plan: Settings navigation and the External tools screen

**Branch**: `claude/029-shell-settings-tools` | **Date**: 2026-12-30 | **Spec**: [spec.md](spec.md) (approved, gate
`9ceac516`; amended by plan squad round 1, fixes 1)

**Input**: Feature specification from `specs/029-shell-settings-tools/spec.md`, spec check 3 with the operator's
answer SPEC-3-01 = (b), mission 030's design at `0fc34d08` (plan approved, OQ-1 = yes), read with `git show`, and plan
squad round 1 with the operator's fork decisions (F1 a, F2 a, F3 a, F4 c, F5 a, F6 a, F7 a, F8 b, F9 a).

## Summary

Add Settings to the Studio shell as one more destination of the existing router (#77) and build the External tools
screen (#78), for both hosts, against 030's fixture host. The route grammar gains `/settings/<section>[/<tool>]`
(`core/routes.ts`). A new pure **settings session** (`src/settings/`) owns everything that needs 030's runtime surface:
capability resolution, the section offer, the External tools reads, the decode-first mapping of the screen's 030
intents to 030's guarded entry points, the late-result helper and this mission's own stale checks. The controller
reaches it through an injected, type-only `SettingsPort` (controller-only option `settingsPort`), so `core/`,
`controller/` and `intents/` keep their layering; `MissionShell.svelte` creates it. The open project's identity for
030's binding arrives as a new optional shell option and `setClient` argument. The frame stays today's
`sk-mission-shell`, with one additive layout value `settings`, a settings flyout toggle and a public `focusContent()`;
the shell composes the settings sidebar and the pressed-toggle Settings action from Ocelle elements. The External tools
screen is one new Lit element, `studio-external-tools-screen`, built from Ocelle primitives, data in and 030 intents
out, whose decisions live in pure mission-ui modules tested in the CI-gated Node project. No contract field, intent,
capability, failure code or `ShellHost` member is added.

## Technical Context

**Language/Version**: TypeScript 5 (strict), Svelte 5 (shell view), Lit 3 (mission-ui elements).

**Primary Dependencies**: mission 030's surface (settings entry points and `createLateResults` in the shell; the
settings vocabulary, constants and rules in mission-ui `src/contract/settings/`, which Node code imports at runtime
only through the deep path `@moes-media/mission-ui/src/contract/settings/index`, while `src/controller/**` and
`src/ui/**` take its types only with `import type` from the mission-ui root so that 030's text-matching
`settings-surface.test.ts` guard stays green unamended (R1, R2); `@moes-media/mission-shell/testing` settings
fixtures and fixture host); vendored Ocelle elements and tokens (`@ocelle/elements`, `@ocelle/tokens` at ca11119,
`vendor/ocelle/`).

**Storage**: none (no persistence, #75).

**Testing**: Vitest. Red evidence: CI-gated Node tests only, namely the Node `logic` project of mission-shell (CI
"Gate: mission-shell"), including the pure mission-ui modules by file path, and the story tooling's `node` suite for
root `scripts/*.test.mjs` (phase 4's `scripts/check-manifest.test.mjs`, R12). Supplementary: the browser `unit` project of mission-shell (Playwright
Chromium; dormant in CI; only files that load no `sk-mission-shell`, no mission-ui root and no `@spec-kitty/*`),
type-checked by svelte-check in CI and run focused per phase and recorded; this includes the External tools element's
browser tests, which live in `packages/mission-shell/test/shell/` because the story tooling runs no mission-ui test
file (research R9). No test file in `packages/mission-ui/test/` changes. Each phase starts with a signatures-only
scaffold commit (`scaffold.sh`). `node --test` script tests in `test:scripts`.

**Target Platform**: the desktop webview and the dashboard browser client, through the shared shell; Storybook for
stories (not runnable until #9 to #14).

**Project Type**: monorepo packages (`packages/mission-shell`, `packages/mission-ui`) and root scripts; no app or
crate changes.

**Performance Goals**: no new budget; settings navigation adds no host read outside Settings.

**Constraints**: no I/O in packages (`lint:no-io`); settings literals only from mission-ui `contract/settings/`
(`lint:data-driven`), except the six 030 intent names, which are spelled in exactly three places, each checked
against 030 (research R12); shell layering (`eslint.config.mjs` 476-500); Node code never imports the mission-ui root;
no new CI job ("keep CI lean"); no contract additions (FR-030).

**Scale/Scope**: 6 settings sections (1 real screen, 5 placeholders), 4 tools, 6 intents consumed (5 fired by the
element).

## Constitution Check

*Gate before Phase 0 and re-checked after Phase 1 design, after plan squad round 1, after the tasks analysis and after the story-runner amendment of 2026-12-31: PASS, with one operator-approved exception (analysis C1, amended to option b; Complexity Tracking).*

| Principle | How this plan meets it |
|---|---|
| I. Screens perform no I/O | `studio-external-tools-screen` takes data and view state as properties, owns its copy, and emits only 030 intents; its `ocelle-*` events are stopped at its root. The settings session calls hosts only through 030's guarded entry points via the injected host; no timers, no storage. |
| II. Host and app boundaries | No change to `apps/*` or `crates/*`; no responsibility crosses the screen/shell/host/core boundary (the shell already owns routing and host calls). The project identity is a shell mount option, not a `ShellHost` member. mission-ui does not import mission-shell (element-local fixtures). Not architectural. |
| III. Contract compatibility | Consumes 030 unchanged; SC-008 diff recorded with the real base at each phase review; any needed addition stops the phase (re-triage). |
| IV. Accessibility, keyboard, visual | Keyboard and focus rules as pure, Node-tested decisions plus supplementary browser tests (real keyboard entry, busy versus disabled, one live region, light and dark); frame-level checks, including the frame tests of T009 and T021, handed to #14 as text (`handoff-14.md`) and reported "not run" (operator exception, Complexity Tracking); visual baselines "not run", with the 11 knowingly invalidated `shell-*` baselines listed (R14). |
| V. Ocelle conventions | Every primitive is an Ocelle element with Ocelle tokens loaded (R6, R7), registered by the module that renders it, including the frame's new settings flyout toggle (`ocelle-button`; the frame's existing `sk-button` controls are #14's); the back item stays a link (Enter), the action a button (Enter, Space); project CSS layout-only with tokens; no component gap found. |
| VI. Naming | New element `studio-external-tools-screen`; no new events (030's `studio-` intents); the manifest gate accepts the `studio-` prefix beside `sk-` (R12). Existing `sk-*` names untouched (#6). |
| VII. Hygiene | Synthetic fixture data only; evidence redacted. |
| VIII. Test-first | Each phase: a signatures-only scaffold (`scaffold.sh`), a red commit of CI-gated Node tests (mission-shell's `logic` project, and the story tooling's `node` suite for root `scripts/*.test.mjs`; `red.sh`, exit 1), then green; supplementary browser tests (all in `packages/mission-shell/test/`, svelte-check-only for the story tooling) written in the red commits and recorded; the frame changes of T009 and T021 get no test in this mission: their tests are handed to #14 as text (`handoff-14.md`), an operator-approved exception (Complexity Tracking; approval evidence: the tasks-gate rows with the operator's id, option c and its amendment to option b); unrunnable checks reported "not run" (R9). |
| IX. Independent review | Phase reviews by `reviewer-renata`, Andy's receipts; operator gates. |
| X. Commits | DCO sign-off, conventional commits. |

## Project Structure

### Documentation (this feature)

```text
specs/029-shell-settings-tools/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── handoff-14.md                   # frame tests and re-run list for #14 (pasted by the orchestrator)
├── contracts/
│   ├── settings-routes.md          # shell route grammar (internal)
│   ├── external-tools-screen.md    # element properties, events, copy, stories
│   └── shell-options.md            # ShellOptions.settings/projectId, setClient, testing export, shell stories
└── tasks.md                        # /speckit-tasks
```

### Source Code (repository root)

```text
packages/mission-shell/
├── package.json                        # + @ocelle/elements, @ocelle/tokens (workspace)
├── src/core/routes.ts                  # settings destination, grammar, settings marker, LAYOUT.settings
├── src/controller/settings-port.ts     # NEW, types only
├── src/controller/shell-controller.ts  # settings navigation, null-client exemption, return point, wait, overlays, intent commands
├── src/controller/snapshot.ts          # ShellSnapshot.settings
├── src/intents/table.ts                # studio-external-tools-screen entries; HostingTag
├── src/settings/session.ts             # NEW: createSettingsSession(host, options) implements SettingsPort
├── src/settings/sections.ts            # NEW: section-to-capability table, offer
├── src/settings/subjects.ts            # NEW: late-result subject encoding
├── src/settings/external-tools.ts      # NEW: reads, decode first, intents → entry points, stale checks, announcements
├── src/client/settings-controllable.ts # NEW: controllable host wrapper (testing entry only)
├── src/testing.ts                      # + createControllableSettingsHost
├── src/ui/options.ts, mount.ts         # ShellOptions.settings, projectId; setClient(…, projectId)
├── src/ui/MissionShell.svelte          # session creation, settings layout, action, sidebar, screen
├── src/ui/navigation.ts                # settings layout case
├── src/ui/settings-navigation.ts       # NEW: pure sidebar model
├── src/ui/SettingsAction.svelte        # NEW: ocelle-button, aria-pressed
├── src/ui/SettingsSidebar.svelte       # NEW: nav landmark, labelled groups, ocelle-nav-item, back link
├── src/ui/SettingsPlaceholder.svelte   # NEW: in-development sections
├── src/ui/focus-return.ts              # NEW: focusPlan (pure) + DOM part
├── src/stories/settings.stories.ts     # NEW (title Shell/Settings)
├── test/setup/browser.ts               # + @ocelle/tokens stylesheet
└── test/logic/settings-*.test.ts, external-tools-*.test.ts; test/shell/settings-*.test.ts,
    test/shell/studio-external-tools-screen.*.test.ts (supplementary)
packages/mission-ui/
├── CHANGELOG.md                        # NEW
├── src/shell-types.ts                  # ShellLayout + 'settings'
├── src/elements/sk-mission-shell/      # layout 'settings', settings flyout toggle, public focusContent()
├── src/logic/external-tools-types.ts   # NEW: view and row types
├── src/logic/external-tools-row.ts     # NEW: pure row model
├── src/logic/external-tools-copy.ts    # NEW: copy table
├── src/elements/studio-external-tools-screen/   # NEW element, fixtures.ts, stories
├── src/story-support/shell-frame.ts    # layout 'settings'
├── src/index.ts                        # register the element, export its types
└── custom-elements.json, ../mission-shell/src/generated/elements.d.ts   # regenerated
                                        # (no file in packages/mission-ui/test/ changes, research R9)
scripts/manifest-rules.mjs              # NEW: manifest rules extracted from check-manifest.mjs (R12)
scripts/check-manifest.mjs, scripts/check-manifest.test.mjs, scripts/settings-story-catalogue.test.mjs
package.json (test:scripts), pnpm-lock.yaml, eslint.config.mjs (boundary pattern **/settings-controllable)
```

**Structure Decision**: two existing packages and root scripts only. Logic that needs 030's runtime lives in
`mission-shell/src/settings/` (research R2); the screen's decisions live in pure mission-ui `src/logic/` modules;
presentation lives in the mission-ui element and the shell's Svelte view.

## Design decisions

- **D1 Settings is a destination of the existing router** (FR-004): one `Destination` member, `LAYOUT.settings`, the
  existing `navigate` / `setRoute` / `routeChanged` paths; no second history. Non-canonical settings routes have a
  defined pure result with a `settings` marker the controller re-resolves; a syntactically invalid tool segment
  resolves like an unknown id (R3, `contracts/settings-routes.md`). The pre-existing pins are amended only in two of
  FR-004's three kinds (pinned-set extensions, the trailing optional `projectId` of `setClient`), as listed with their
  kind in R13; the third kind (an allowed guard edge) is not used, because 030's `settings-surface.test.ts` matches
  by text and the design keeps it green (D2).
- **D2 Settings session behind a type-only port** (R2): `src/settings/session.ts` implements `SettingsPort`;
  `MissionShell.svelte` creates it and passes it as the controller-only `settingsPort` (so `ShellOptions` equals
  `Omit<ShellControllerOptions, 'afterRender' | 'settingsPort'>`), and destroys it on unmount. Node tests use a fake
  port for controller edge cases and compose the real session on the fixture host for the rest. With no port, the
  offer is empty: no Settings action, settings routes fall back (US2 AS5). `src/controller/**` and `src/ui/**` never
  write the deep contract path or any other text 030's `settings-surface.test.ts` scans for: `settings-port.ts` types
  `intent`'s `name` with `IntentName` by `import type` from the mission-ui root, and `MissionShell.svelte` imports
  only `../settings/session` (R1, R2).
- **D3 Capability wait and project state** (FR-033, R4): pending settings route, `loading` layout, no notification,
  one resolution. A project is open when the controller has a client; that is known at mount and on each `setClient`,
  so only the capability wait holds a route. Settings destinations are exempt from the desktop null-client coercion.
- **D4 Project identity** (R4, fork F1 = a): `ShellOptions.projectId` and `setClient(client, route?, projectId?)`;
  project-bound requests are bound to it when a project is open, else to none.
- **D5 Return point split** (R5, forks F2 = a, F3 = a): destination and token in the controller; the focus target is
  the element focused at entry (normally the Settings action), recorded and restored by `src/ui/focus-return.ts`;
  fallback the frame's public `focusContent()` (the main content region).
- **D6 Frame and sidebar** (R6): additive `settings` layout in `sk-mission-shell` with no section landmark of its own
  and a settings flyout toggle at the collapsed tier, an `ocelle-button` (constitution V; "Settings sections",
  `aria-expanded`, `aria-controls` set after each render because the flyout exists only while open, focus return;
  the toggle in the icon column of `shell-parts.ts`, the trigger in `currentIcon()` of `shell-overlays.ts`). The shell composes the sidebar in the `sidebar-section` slot: one
  `<nav aria-label="Settings">`, two lists labelled by level-2 headings, `ocelle-nav-item` links whose `href` is
  `routeHref` (`#/settings/...`, like every existing shell nav item) and a final back link (Enter only, fork F4 = c).
  The Settings action is an `ocelle-button` toggle in `top-bar-actions`. Each module that renders an Ocelle element
  imports its exact `@ocelle/elements/<tag>.js` export for registration (`SettingsAction.svelte`,
  `SettingsSidebar.svelte`, the frame for its toggle, the screen element); tests do not register them for it. Every settings navigation closes the drawer and flyout in
  the controller. Escape closes only the drawer or flyout (existing overlay behaviour). Ocelle tokens are loaded in
  the mission-shell browser test setup, which every supplementary browser test uses; mission-ui gains a changelog.
- **D7 Screen element** (R7, `contracts/external-tools-screen.md`): mode, draft and expansion are element state; the
  element applies FR-017, FR-018's edit rule, FR-037 and the browse rule. Its decisions (row model, copy table) are
  pure mission-ui modules with Node tests (fork F5 = a); its property types are mission-ui exports. `ocelle-*` events
  are contained; edits follow the native `input` event; disclosure toggles drive `expanded`; `busy` for own pending
  requests; one polite live region speaks an announcement list by `seq`; element-local fixtures.
- **D8 Stale and pending rules** (R8): subjects from `subjects.ts`; inventory newest-issued-wins (FR-036); one device
  patch at a time (FR-040); the browse and test-candidate checks are the element's; answers after the visit settled
  silently (SPEC-3-05); `enterTools` resets the visit's values; `projectChanged` clears accepted tests, project-bound
  pending and `rescanPending` (data-model).
- **D9 Decode first** (SPEC-3-01 = b, FR-020): the session decodes every intent detail with 030's
  `decodeIntentPayload` before any capability check or host call; a relative test candidate shows `invalid-value`
  (test) on the row; any other undecodable detail is refused silently.
- **D10 Refusals** (FR-024): the session checks the capability and `offerAction` before calling an entry point and
  shows nothing for a refusal; 030's entry point repeats the check (`capability-missing`, never shown).
- **D11 Diagnostics and setup guidance** (FR-016, FR-039): `studio-open-diagnostics` → `openDiagnostics`, which pushes
  `settings/diagnostics[/<tool>]` when the detail decodes and Diagnostics is offered, else nothing. No table entry and
  no manifest event for `studio-open-setup-guidance` (R12).
- **D12 Intent names and the manifest gate** (R12, fork F7 = a): literals in exactly the element's dispatch sites,
  the `INTENT_TABLE` keys (`satisfies` 030's intent-name type) and the generated typings; the manifest gate accepts
  `studio-` beside `sk-`, with a plant test.
- **D13 Where checks run** (R9, forks F5 = a, F6 = a, F9 = a; story-runner amendment, operator option b): CI-gated
  Node tests are the red evidence; browser tests that do not load the frame are recorded supplementary evidence
  and all live in `packages/mission-shell/test/` (the story tooling gives `packages/mission-ui/test/*.test.ts` no
  runner, so a changed file there makes `red.sh` and `tdd-check.sh` unusable); the frame tests of T009 and T021 are
  not written here but handed to #14 (`handoff-14.md`); frame-level checks, story review and visual baselines are
  "not run". No stand-in for `@spec-kitty/elements`.
- **D14 Stories** (R14, fork F8 = b): story ids `SET-S-nn`, two titles of at least four stories, element stories in
  `shellFrame` with the `settings` layout and width tags, light variants by a story-level decorator, a CI-run
  catalogue test. The tested state is covered by interaction tests, not a story.
- **D15 Fixture host** (R10): 030's `createSettingsFixtureHost` plus `createControllableSettingsHost` in `./testing`.

## Phases

Entry condition: phase 1 starts only after mission 030 is merged to `main` and `main` is merged into this branch (no
rebase); phase 1's T001 records the landed 030 commit and diffs it against research R1 (R1, FR-030).

Each phase is test-first: a signatures-only scaffold commit (recorded by `scaffold.sh`; the new modules with their
exports and no behaviour, and a phase's new package dependencies, so the red tests fail on assertions and not on a
missing module, research R9 "Scaffolds and import specifiers"; a scaffold may also carry a behaviour-preserving
extraction of existing code that a red test needs as its seam, as phase 4 does for `scripts/manifest-rules.mjs`, R12),
a red commit of the named CI-gated Node tests (proven by `red.sh`, exit 1), then green. Tests import a module this mission adds by a relative specifier (FR-018 of
the story tooling counts no bare-package specifier); a module a `test/shell/` file imports is scaffolded without the
members or props that file uses. No phase changes a file in `packages/mission-ui/test/`. Each
phase routes to `implementer-ivan` (no landed specialist owns `packages/mission-*`; `docs/development-workflow.md`
"Implementer routing"). Supplementary browser files are recorded, not red evidence; "not run" items are reported with
their reason (R9). Each phase review records the SC-008 diff with the real base sha. `SettingsPort` grows by phase:
phase 1 declares the offer members, phase 3 the External tools members.

| Phase | Requirements | Red evidence (CI-gated Node: mission-shell `test/logic/`; root `scripts/*.test.mjs` in the story tooling's `node` suite) | Supplementary / not run | Touches |
|---|---|---|---|---|
| 1. Settings routes and navigation | FR-001–FR-008, FR-011 (offer, placeholder), FR-012 (layout value), FR-031 (controller: toggle, close target, label), FR-032 (controller), FR-033, SC-001, SC-002 (destination and notifications), SC-003 (R13 amendments) | `settings-routes.test.ts` (grammar, markers, round trip, malformed corpus), `settings-navigation.test.ts` (enter, close, Back/Forward, return point, sync callback, null-client exemption, project sections without a project), `settings-offer.test.ts` (section table, in-development switch, offer change on `setClient`), `settings-composition.test.ts` (real session + controller on the fixture and controllable hosts: US2 AS5, AS6 offline service, AS7, FR-008), `settings-module-graph.test.ts` (session graph; runtime edges only, `import type` skipped, planted type-only and runtime edges as controls) | Not written here, handed to #14 (`handoff-14.md` § A; operator option b): the `settings` layout frame tests (no landmark of its own, `sidebar-section` slot at each tier, label "Settings sidebar") | mission-shell: `src/core/routes.ts`, `src/controller/settings-port.ts` (new), `src/controller/shell-controller.ts`, `src/controller/snapshot.ts`, `src/settings/sections.ts` (new), `src/settings/session.ts` (new; offer part), `src/client/settings-controllable.ts` (new), `src/testing.ts`, `src/ui/options.ts`, `src/ui/mount.ts`, `src/ui/MissionShell.svelte` (session creation, settings render path with placeholders for every section), `src/ui/SettingsPlaceholder.svelte` (new), `src/ui/navigation.ts`, `src/generated/elements.d.ts`, `test/logic/routes.test.ts` and `test/shell/entry.test.ts` (R13 amendments; 030's `test/logic/settings-surface.test.ts` is not changed), the five new test files; mission-ui: `src/shell-types.ts`, `src/elements/sk-mission-shell/*` (layout `settings`), `custom-elements.json`, `CHANGELOG.md` (new); root: `eslint.config.mjs` (boundary pattern `**/settings-controllable`) |
| 2. Settings frame, action and sidebar | FR-005 and FR-032 (view focus), FR-009, FR-010, FR-031 (UI), FR-034, US1 AS1/5/6, US6, SC-007 | `settings-sidebar-model.test.ts` (`settings-navigation.ts`: groups, items, current, back label and route, `routeHref` hrefs, project group name), `settings-focus-plan.test.ts` (`focusPlan`), `settings-overlays.test.ts` (settings navigation closes drawer and flyout; close target) | Supplementary (written in the red commit, additional red not recorded by `red.sh`): `test/shell/settings-focus-return.test.ts` (plain DOM and shadow roots), `test/shell/settings-action.test.ts`, `test/shell/settings-sidebar.test.ts` (each component mounted alone, the test importing no `@ocelle/elements` and asserting the component registered its Ocelle element; names, landmark, groups, `aria-current`, `#/` hrefs, marker and focus outline with tokens, Enter, light and dark). Not run: frame tiers, one sidebar region and no horizontal scroll (SC-007 layout), flyout toggle and drawer Escape, focus restore through the mounted shell, PropsHost case. Not written here, handed to #14 (`handoff-14.md` §§ B, C; operator option b): the frame tests of the settings flyout toggle and `focusContent()` | mission-ui: `src/elements/sk-mission-shell/*` (settings flyout toggle as an `ocelle-button`, public `focusContent()`), `custom-elements.json`, `CHANGELOG.md`, `src/story-support/shell-frame.ts`; mission-shell: `src/generated/elements.d.ts`, `src/controller/shell-controller.ts`, `src/controller/snapshot.ts`, `src/ui/MissionShell.svelte`, `src/ui/SettingsAction.svelte` (new), `src/ui/SettingsSidebar.svelte` (new), `src/ui/settings-navigation.ts` (new), `src/ui/focus-return.ts` (new), `src/stories/settings.stories.ts` (new; SET-S-20 to 25), `package.json`, `test/setup/browser.ts`, the three new logic and three new shell test files; root: `pnpm-lock.yaml`, `scripts/settings-story-catalogue.test.mjs` (new), `package.json` (`test:scripts`) |
| 3. External tools session | FR-018 (shell check), FR-020, FR-021, FR-022 (as data), FR-023 (session side), FR-024, FR-026, FR-035, FR-036, FR-038 (placement), FR-040, FR-041 (session side), US2 AS3/AS8, US4 (session), US5 AS2, SC-004 (shell), SC-005 (session cases), SC-006 (data), SC-009 (placement) | `settings-tools-session.test.ts` (entry and re-entry reads, view state, visit reset, project change, newest-issued inventory, announcements as data), `settings-tools-intents.test.ts` (decode first, relative candidate, refusals including OQ-1, repeats, one device patch, shell Apply check), `settings-tools-stale.test.ts` (late, superseded and after-visit answers), `settings-composition.test.ts` (extended: entry read, project change), `settings-module-graph.test.ts` (extended) | — | mission-shell: `src/settings/external-tools.ts` (new), `src/settings/subjects.ts` (new), `src/settings/session.ts`, `src/controller/settings-port.ts`, `src/controller/shell-controller.ts` (enter, leave, project change), `src/controller/snapshot.ts` (`tools`), the three new test files and the two extended ones; mission-ui: `src/logic/external-tools-types.ts` (new; the shell imports it type-only by its deep path, never the root, R1, R7) |
| 4. External tools screen and its wiring | FR-013–FR-019, FR-022 (speaking), FR-023 (element side), FR-025, FR-027, FR-028, FR-037, FR-038 (copy), FR-039, FR-041 (element side), US3, US4 (element), US5 AS1/AS3, SC-004 (element), SC-005 (element cases), SC-006 (rendering), SC-009 (text) | `external-tools-row.test.ts` (relative path, R1: seeding, edits, gates, browse rule, applied and reset reactions, expandSeq, busy versus disabled, focus after results, controls by `offerAction`, every intent payload through `intentDetail`), `external-tools-copy.test.ts` (every code × kind, keys, status keys and labels, viewing-impact text, files-only sentence, scan-state labels, last completed scan, totals, scope statement, saved-location and loading or empty texts), `settings-intent-table.test.ts` (forwarding, `openDiagnostics`, `satisfies` keys), `external-tools-manifest.test.ts` (manifest events equal 030's constants; no setup guidance), `settings-module-graph.test.ts` (extended to the mission-ui logic modules); `scripts/check-manifest.test.mjs` (in-memory plants against the side-effect-free `scripts/manifest-rules.mjs`, imported as `./manifest-rules.mjs`, never `check-manifest.mjs` itself, R12; red in the story tooling's `node` suite, added to `test:scripts` in green, not in the red commit) | Supplementary (written in the red commit, additional red not recorded by `red.sh`): mission-shell `test/shell/studio-external-tools-screen.{render,states,editing,a11y,events}.test.ts` (svelte-check-only for the story tooling, type-checked in CI, run focused in mission-shell's `unit` project; rows and totals, keyboard, payloads, document-level event list with a positive control, disclosure `click()`, typing without blur, busy focus, live-region counts including two identical results, tested state, dashboard tab-through for SC-004, light and dark). Not run: mounted-shell External tools flows, story review, SC-004 measured in the dashboard stories, visual baselines | mission-ui: `src/logic/external-tools-row.ts` (new), `src/logic/external-tools-copy.ts` (new), `src/elements/studio-external-tools-screen/*` (new: element, `fixtures.ts`, stories SET-S-01 to 15), `src/index.ts`, `custom-elements.json`, `CHANGELOG.md`; mission-shell: the five new `test/shell/studio-external-tools-screen.*.test.ts` files, `src/generated/elements.d.ts`, `src/intents/table.ts` (entries, `HostingTag`), `src/controller/shell-controller.ts` (`settingsIntent`, `openDiagnostics`), `src/ui/MissionShell.svelte`, `src/stories/settings.stories.ts` (SET-S-26, 27), the four new logic test files; root: `scripts/manifest-rules.mjs` (new in the scaffold with today's `sk-` rules extracted from `check-manifest.mjs`; accepts `studio-` in green, R12), `scripts/check-manifest.mjs` (uses the rules module), `scripts/check-manifest.test.mjs` (new), `scripts/settings-story-catalogue.test.mjs`, `package.json` (`test:scripts`), `eslint.data-driven.config.mjs` (only if 030's selectors flag the intent literals, R12) |

Phases run in order 1 → 2 → 3 → 4. Phase 4 regenerates the shell's element typings together with the intent table
entries, `HostingTag` and the forwarding commands, so svelte-check's intent coverage holds on every phase commit.
Until phase 4, the External tools section renders the in-development placeholder.

## Spec deltas (applied by the plan squad's fix step; research R11)

1. SPEC-3-01 = (b), operator: decode first (FR-020), `invalid-value` (test) row (FR-038), relative-draft edge case
   rewritten, SC-009 case added.
2. Notes SPEC-3-02 to 3-05 recorded as Assumptions and applied to FR-022, FR-023 and FR-039.
3. FR-018's shell check restated as the check the shell can make (R7).
4. Squad round 1 forks: FR-005, FR-032, US1 AS1, SC-002 (focus target, content fallback); FR-031 (back link, Enter);
   FR-027 (tested state by interaction tests); FR-004, SC-003 (named amendments of three kinds, R13); project identity and
   project state (Assumption).

## Risks

- **030 lands with differences** (fixture host options, OQ-1 check order, guard test form, data-driven selectors):
  phase 1's T001 reads the landed code; a needed contract addition stops the phase and returns to triage (FR-030).
- **Dormant browser gates and the absent `@spec-kitty/elements`**: frame-level focus, tier and keyboard checks are
  "not run" until #9 to #14; the decisions behind them are Node-tested and the frame-free parts are recorded locally
  (R9). If the squad or operator wants CI coverage, a narrow CI job is an operator fork (not planned: "keep CI lean").
- **#14 rework and re-run list**: the `settings` layout, the settings flyout toggle and the composed sidebar move onto
  `ocelle-app-shell` in #14, which holds #77's frame clauses, must write and run the frame tests of T009 and T021 and
  must run this mission's "not run" items: SC-007's layout part, the flyout toggle and drawer Escape (US1 AS5, US6),
  focus restore through the mounted shell (US1 AS1, AS6), the PropsHost case and the mounted-shell External tools
  flows. `handoff-14.md` is that list as paste-ready text; the orchestrator posts it on #14 (the lane cannot write to
  GitHub).
- **Frame changes without a test in this mission**: T009 and T021 change `sk-mission-shell` with no test written here
  (operator option b). Their decisions that can be pure are Node-tested; the rendered frame is reviewed by reading
  the diff against `handoff-14.md` §§ A to C at the phase 1 and phase 2 reviews.
- **Svelte-check-only browser tests and `tdd-check`**: a `test/shell/` file does not run in the story tooling, so on
  the scaffold it counts as red only by a test-located svelte-check diagnostic (FR-018). The scaffold therefore omits
  the members or props those files use (research R9). If the reviewer finds a phase 2 or phase 4 `tdd-check` still
  unusable for this reason, that is an operator question at the phase gate (accept, or a tooling change), not a
  reason to move the files back into `packages/mission-ui/test/`.
- **Storybook and host pages**: the Storybook preview still imports `@spec-kitty/*` and does not load Ocelle tokens;
  replacing it is #9 to #14's. The host pages that must load `@ocelle/tokens` are #79's and #85's.
- **Untyped Ocelle markup**: `scripts/typings.mjs` reads only mission-ui's manifest, so Ocelle element attributes used
  in the shell's Svelte files are not type-checked; the supplementary browser tests are the check for those files.
- **Element-held draft**: the shell cannot observe edits (no new event), so the "any edit" Apply rule rests on the
  row model's Node tests and the element; the shell's candidate check is the CI-tested defence.
- **Baselines**: the 11 `shell-*` visual baselines will differ when `visual` returns (R14); phase 2 carries the list.

## Complexity Tracking

| Exception | Scope | Rationale | Approval | Sunset |
|---|---|---|---|---|
| Constitution VIII (and IV interaction tests): frame behaviour changes with no test in this mission | The frame changes of T009 (the `settings` layout of `sk-mission-shell`) and T021 (the settings flyout toggle and the public `focusContent()`) only. Their tests (formerly T048, T049, removed) are not written in this mission: `handoff-14.md` §§ A to C states each test and its assertions for #14 to write and run | `@spec-kitty/elements` is absent, so any file that loads `sk-mission-shell` cannot run, and the `unit-tests` gate is dormant; and the story tooling (`tooling/speckit/bin/story-suites.mjs`, `runnerOf()`) gives `packages/mission-ui/test/*.test.ts` no runner, so writing them in a phase range makes `story-test.sh` exit 2 for `red.sh` and `tdd-check.sh` | Operator decision on analysis finding C1, option c (relayed by the orchestrator, 2026-12-30), amended by the operator to option b (relayed by the orchestrator, 2026-12-31: the tests go to #14 as text in its re-run list; the exception stands with the same scope and sunset). Its evidence with the operator's id is in `approvals.md` (`record-gate.sh`): the tasks-gate row of 2026-12-30 (option c, scope T009 and T021, sunset #14) and the tasks-gate row the orchestrator records for this amendment, whose note names option b; T047 repeats this row in the pull request description (constitution VIII, Governance) | #14: the exception ends when #14 has written and run every test of `handoff-14.md` §§ A to C (and its re-run list), on `sk-mission-shell` with `@spec-kitty/elements` back or on `ocelle-app-shell` |
