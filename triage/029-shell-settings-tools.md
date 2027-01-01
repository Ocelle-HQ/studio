---
triage: 029
issues: [77, 78]
decision: mission
class: feature
areas: [svelte, lit, a11y, visual]
target: "shell-settings-tools"
in_scope: [77, 78]
out_of_scope: [73, 14, 10, 79, 85, 75, 76, 80, 81, 83, 86, 87, 69]
semver: minor
spec_prompt: "Mission shell-settings-tools per triage 029, after #73 (triage 030) lands: #77 (settings gear in the top-bar-actions slot, one settings sidebar built from Ocelle elements inside today's sk-mission-shell frame and tiers, typed settings destinations with parse/format, deep links, unknown-route fallback, close/back with destination and focus restore, no duplicate routeChanged on replace, capability-mounted actions) and #78 (SET-03/04 External tools screen on Ocelle elements with healthy and degraded stories, path draft/test/apply/reset states, stale-result rejection, dashboard read-only), fixture host only, consuming #73's vocabulary unchanged; the Ocelle frame clauses of #77 move to #14; no host or Tauri wiring (#79, #85), no persistence (#75), no discovery (#76)."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-30T11:58:31Z
---
# Triage 029: Settings navigation and the External tools screen

## Issues read

- **#77** "Wire the settings gear, routes and responsive sidebar into the Studio shell" (open; labels accessibility,
  enhancement, ocelle; part of epic #70, P0; no comments). It adds a top-bar Settings action and one settings context
  sidebar grouping General, Appearance, External tools and Diagnostics (application) and Project settings and
  Dashboard layout (open project). It needs typed destinations with parse/format, deep links to a tool or to
  diagnostics, close/back semantics, an unknown-route fallback, restore of the prior destination and focus, and no
  loop through `routeChanged` on replace. It must use the Ocelle app shell, top bar, nav items and drawer across the
  expanded, compact and narrow tiers, and let host capabilities decide which actions are mounted. Unfinished
  destinations are hidden in live builds. **Prerequisite: #73.** Boundary: no second router, no screen I/O, no new
  settings persistence, and no parallel reimplementation of #14.
- **#78** "SET-03/04 · Build the External tools screen and path editing states" (open; same labels; part of #70,
  P0; no comments). It shows Git, Spec Kitty CLI, Mission Status and Spec Kit CLI as expandable rows with role,
  version, status, totals and last scan, plus empty, pending, partial, permission-denied and untested states. On
  desktop it offers Automatic or Custom path with a separate draft, Browse, Test connection, Apply and Reset; a draft
  survives failure or cancellation; late results are rejected. In dashboard mode, host capabilities suppress every
  edit, browse and probe control. The work uses the fixture host only. **Prerequisites: #73, #77.** Element
  availability must line up with #10 and #14. Boundary: UI, shell intent mapping and fixture stories only.
- Also read: epic #70 (closed tracker; its pickup order says to start with #73, then #77, then #78 "for the dashboard
  first"); #73's body; #14's body; the titles and states of #10, #30, #68, #69, #71, #75, #76, #79, #80, #81, #83,
  #85, #86, #87, PR #127 (016 desktop host design) and PR #128 (017 dashboard host design);
  `.specify/memory/constitution.md` I to VI; `tooling/speckit/governance/classes.json`;
  `packages/mission-shell/src/core/{host,routes}.ts`; `packages/mission-ui/src/story-support/shell-frame.ts`;
  the tag list in `vendor/ocelle/elements/custom-elements.json`; `docs/design/settings/` (present: SET-01 to SET-10);
  triage records 009, 013, 014 and 027.

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #73 / triage 030 | open issue, own mission (operator Q1 = A) | hard prerequisite of both | Defines the Studio-owned preferences, tool observation and host capability contract in Rust and TypeScript with shared fixtures, plus screen intent names and payload ownership. Nothing exists yet: `ShellHost` (`host.ts`) has no capabilities, and the repository has no settings or tool types. Its scope (`contracts/`, `crates/studio-core`, `mission-shell`) is a cross-runtime contract change, triaged separately as 030 in its own lane. This mission starts only after it lands. |
| #14 | open issue, not started | receives #77's frame clauses (operator Q2 = c) | Rebuilds `sk-mission-shell` on `ocelle-app-shell`, `ocelle-top-bar`, `ocelle-drawer` and `ocelle-nav-item`. Today no package uses those elements; the gear is an `sk-button` in story frames only. #77 asks for the Ocelle frame and also forbids reimplementing #14. Today's frame already has a `top-bar-actions` slot, a `sidebar-section` slot, a drawer and the expanded, collapsed and mobile tiers, which is where this mission mounts the gear and the settings sidebar. #14 itself depends on #10. |
| #10 | open issue | neighbour | Swaps the design-library elements that have an Ocelle counterpart. #78 must line up element availability with it. The Ocelle elements #78 needs (`ocelle-form-input`, `ocelle-segmented-choice`, `ocelle-notice`, `ocelle-pill-tag`, `ocelle-button`, `ocelle-disclosure`, `ocelle-context-sidebar`) are already vendored. |
| #68 / triage 009 | merged PR, landed mission | foundation | Typed shell surface and `routeChanged` with `{ replace }`. #77's no-loop rule builds on it. |
| #69 / triage 014 | open issue | test-coverage risk | The browser-mode vitest `unit` project for mission-shell is dormant. #77 and #78 both ask for interaction and integration evidence that depends on it. |
| #75, #76 | open issues | out of scope | Persistence and discovery supply real data later. Both #77 and #78 use fixtures. |
| #79, #85 / PR #127, PR #128 | open issues, open design PRs | out of scope (operator note) | Tauri and host wiring. Missions 016 and 017 (the hosts) are designed but not built. |
| #80, #81, #83, #86, #87 | open issues | later consumers | Dashboard tool health, Diagnostics, Project settings, General, Appearance. #77 only routes to them, with fixture content. |
| #71 | merged PR | input | The design files are in `docs/design/settings/`. |

## Decision and class

**Decision: `mission`, class `feature`, target `shell-settings-tools`.** The operator answered both earlier questions:

- **Q1 = A (sequence).** #73 runs first as its own `cross-runtime-contract` mission (triage 030, a separate lane).
  This mission depends on #73 and starts after it lands. It consumes #73's tool observation, host capability and
  intent vocabulary as landed and adds no contract field, intent or `ShellHost` member of its own.
- **Q2 = c (current frame, Ocelle content).** The settings gear and the settings sidebar go into today's
  `sk-mission-shell` frame and its existing tiers, built from Ocelle elements (`ocelle-nav-item`,
  `ocelle-context-sidebar` or equivalent, `ocelle-button`). #78's screen uses Ocelle elements throughout
  (constitution V). #77's frame-element clauses move to #14 (listed below). The frame itself is not rebuilt here.

Why a mission and why `feature`: two user stories (settings navigation, External tools), new user-visible behaviour
and new public surface (settings routes in `packages/mission-shell`, a new screen element in `packages/mission-ui`),
all within the frontend runtime. With Q1 = A it touches no `contracts/`, no Rust and not both sides of one
interface, so it is not `cross-runtime-contract`. It touches no tooling, CI or security boundary, so it is not
`governance-security`.

**Not architectural (FR-018):** routing stays in the shell, I/O stays out of packages, the screen only emits intents,
and no dependency direction between units changes. The shell starts depending on #73's types, which is the direction
#73 sets up, not a new one.

**Re-triage triggers.** Stop and re-triage as a mission with a heavier class if any of these happen: the work needs an
intent, a `ShellHost` member or a contract field that #73 did not land (`cross-runtime-contract`); or it needs to
rebuild the `sk-mission-shell` frame on `ocelle-app-shell`, `ocelle-top-bar` or `ocelle-drawer` (that is #14's
work, and doing it here would break #77's own boundary).

Areas `[svelte, lit, a11y, visual]`; `review-plan.mjs plan feature` accepts them with no missing required areas.
`semver: minor`: new routes, a new element and new uses of host capabilities, all additive.

### Clauses of #77 that move to #14

The operator should add these to #14. They are quoted from #77 ("Required behavior", "Start here" and
"Verification and handoff"), with the part that moves marked:

1. **"Use the Ocelle app shell, top bar, nav items and drawer."** In #14: when `sk-mission-shell` moves onto
   `ocelle-app-shell`, `ocelle-top-bar`, `ocelle-nav-item` and `ocelle-drawer`, the settings gear (in
   `top-bar-actions`) and the settings sidebar that this mission adds move with it.
2. **"Respect its expanded, compact and narrow tiers."** The Ocelle tier names. In #14: the settings entry points
   and settings sidebar map onto Ocelle's expanded, compact and narrow tiers along with the shell's other layouts.
   This mission respects today's expanded, collapsed and mobile tiers instead.
3. **"Coordinate frame integration with #14, #30 and design PR #68. Check their landed route, focus and history
   behavior before editing."** In #14: the frame migration must keep the settings routes, close/back focus restore
   and the no-duplicate-`routeChanged` behaviour that this mission lands, and re-run its route and integration tests.
4. **"Show the top-bar and drawer stories"**, for the Ocelle frame. This mission shows them in today's frame. In
   #14: the settings layout joins "every layout, width tier, drawer and flyout" in #14's acceptance criterion
   "The shell stories ... render on the Ocelle frame".
5. **Acceptance criterion 3, re-checked on the Ocelle frame:** "At 1280, 900 and 390 CSS pixels the selected item is
   identifiable, keyboard activation works, Escape closes the drawer and no second sidebar or horizontal page
   scroll appears." This mission meets it in today's frame. In #14 the same check is repeated for the settings
   layout after the migration.

What stays in #77 (this mission): the clause "The current item needs a visible marker and an accessible name even
when collapsed" for the settings sidebar items, met in today's collapsed tier and flyout (the rail's own marker is
already #14's carried-over item "Current rail item"); "Host capabilities control which actions are mounted"; the
boundary "No second router, screen I/O, new settings persistence or parallel reimplementation of #14"; and all
three acceptance criteria, checked against today's frame.

## Scope

In scope:

- **#77:** typed settings destinations in `packages/mission-shell/src/core/routes.ts`, covering parse, format,
  deep links to a tool or to diagnostics, the unknown-route fallback and absent-project handling. Application pages
  usable with no project open. Close/back with restore of the prior valid destination and focus. Push and replace
  without duplicate `routeChanged` calls, tested with a synchronous callback. The gear in the `top-bar-actions` slot
  and one settings sidebar in today's sidebar region (drawer at the mobile tier, flyout at the collapsed tier), built
  from Ocelle elements, both mounted according to #73's host capabilities. Fixture content for unfinished sections,
  hidden in live builds. Existing project and mission routes, and the dashboard restriction on project selection,
  stay intact. Top-bar and drawer stories at 1280, 900 and 390 CSS pixels. If `sk-mission-shell` needs a new layout
  value or slot for settings, that is an additive change to its public surface, recorded in its manifest and
  changelog; it is not a frame rebuild.
- **#78:** one External tools element in `packages/mission-ui/src/elements/` (Studio naming per constitution VI) on
  Ocelle elements, with the SET-03 and SET-04 stories plus the collapsed, error, testing, saved and read-only stories.
  Draft, test, apply and reset states, stale-result rejection by request identity, one expanded row, a single
  announcement, and shell intent mapping (using #73's intent names) to fixture host responses. Interaction tests use
  a controllable deferred host response. `pnpm lint:no-io` and `pnpm manifest:check` must pass.

Out of scope: #73 (triage 030, its own mission and prerequisite), #14 (receives the clauses above) and #10, host or
Tauri wiring (#79, #85, missions 016 and 017), persistence (#75), discovery (#76), dashboard tool health (#80), and
the content of the other settings screens (#81, #83, #86, #87). Turning on #69's browser project is also out of
scope: it is a dependency whose state must be reported, not fixed here.

## Risks and open questions

- **Dependency on #73.** The spec cannot be written until #73's vocabulary has landed; recheck its final intent names,
  capability flags and tool observation shape at spec time. A gap found there is a re-triage, not a local addition.
- **#14 must take the clauses.** Until the operator adds the five items above to #14, #77's frame requirement is
  carried by nobody. The operator should edit #14 (and may note on #77 that those clauses moved) before this mission
  lands.
- **Second sidebar.** In today's frame the settings sidebar must replace the project or mission sidebar content in
  the sidebar region, not stack a second one beside it (acceptance criterion 3). The spec must decide how the
  settings layout selects its sidebar without a second router.
- **Rework on #14.** Placing the entries in today's frame means #14 moves them again. Keeping them in the existing
  slots (`top-bar-actions`, `sidebar-section`) keeps that move small.
- **Dormant browser tests (#69).** Keyboard, focus and interaction evidence for #77 and #78 may not run in CI until
  #69 lands. The mission must report which checks actually ran.
- **Fixture versus live.** Fixture stories do not prove either host works. Hidden-in-live-build destinations need
  a build-time or capability switch that is not a second router.
- **Dashboard read-only.** Suppressing mutating controls must be capability-driven and verified by keyboard
  reachability, not just hidden visually (#78 acceptance criterion).
- **Moving base.** Missions 016 and 017 (PR #127, PR #128) may change `ShellHost` expectations before this mission
  starts. Recheck at spec time.
