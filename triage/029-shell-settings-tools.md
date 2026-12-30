---
triage: 029
issues: [77, 78]
decision: decision-needed
class: "-"
areas: [svelte, lit, a11y, visual]
target: "-"
in_scope: [77, 78]
out_of_scope: [73, 14, 10, 79, 85, 75, 76, 80, 81, 83, 86, 87, 69]
semver: minor
spec_prompt: "Once the operator answers Q1 and Q2 of triage 029: one mission, shell-settings-tools, for #77 (settings gear, typed settings destinations with parse/format, deep links, close/back and focus restore, one responsive settings sidebar) and #78 (SET-03/04 External tools screen with healthy and degraded stories, path draft/test/apply/reset states, dashboard read-only), fixture host only, building on the tool, capability and intent vocabulary that #73 lands, with no host or Tauri wiring (#79, #85), no persistence (#75) and no discovery (#76)."
status: proposed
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
| #73 | open issue, not started | hard prerequisite of both | Defines the Studio-owned preferences, tool observation and host capability contract in Rust and TypeScript with shared fixtures, plus screen intent names and payload ownership. Nothing exists yet: `ShellHost` (`host.ts`) has no capabilities, and the repository has no settings or tool types. Its scope (`contracts/`, `crates/studio-core`, `mission-shell`) is a cross-runtime contract change. |
| #14 | open issue, not started | prerequisite of #77's frame clauses | Rebuilds `sk-mission-shell` on `ocelle-app-shell`, `ocelle-top-bar`, `ocelle-drawer` and `ocelle-nav-item`. Today no package uses those elements; the gear is an `sk-button` in story frames only. #77 asks for the Ocelle frame and also forbids reimplementing #14. |
| #10 | open issue | neighbour | Swaps the design-library elements that have an Ocelle counterpart. #78 must line up element availability with it. The Ocelle elements #78 needs (`ocelle-form-input`, `ocelle-segmented-choice`, `ocelle-notice`, `ocelle-pill-tag`, `ocelle-button`, `ocelle-disclosure`, `ocelle-context-sidebar`) are already vendored. |
| #68 / triage 009 | merged PR, landed mission | foundation | Typed shell surface and `routeChanged` with `{ replace }`. #77's no-loop rule builds on it. |
| #69 / triage 014 | open issue | test-coverage risk | The browser-mode vitest `unit` project for mission-shell is dormant. #77 and #78 both ask for interaction and integration evidence that depends on it. |
| #75, #76 | open issues | out of scope | Persistence and discovery supply real data later. Both #77 and #78 use fixtures. |
| #79, #85 / PR #127, PR #128 | open issues, open design PRs | out of scope (operator note) | Tauri and host wiring. Missions 016 and 017 (the hosts) are designed but not built. |
| #80, #81, #83, #86, #87 | open issues | later consumers | Dashboard tool health, Diagnostics, Project settings, General, Appearance. #77 only routes to them, with fixture content. |
| #71 | merged PR | input | The design files are in `docs/design/settings/`. |

## Decision and class

**Decision: `decision-needed`.** #77 and #78 belong together as one mission (more than one user story, new public
surface in `packages/mission-shell` and `packages/mission-ui`, and #78 depends on #77). But I cannot bound the scope
without two operator choices, because both issues depend on prerequisites that have not started, and their own
boundaries forbid working around those prerequisites.

### Q1: the #73 vocabulary (tool observations, host capabilities, intent names)

Both screens depend on types that #73 owns. Constitution III says intent names and payloads are a contract with
every host, and a field is never added on one side only.

- **(A) Sequence (recommended).** Triage and run #73 first as its own `cross-runtime-contract` mission. Then
  run this mission for #77 and #78 as class `feature`, areas `[svelte, lit, a11y, visual]` (minimum 16 agent calls
  for one phase). This follows #70's own pickup order. If the mission then has to add or rename an intent, a
  `ShellHost` member or a contract field that #73 did not define, it is re-triaged as `cross-runtime-contract`.
- **(B) Fold #73 in.** One mission covering #73, #77 and #78, class `cross-runtime-contract`, areas
  `[contract, rust-host, svelte, lit, a11y, visual]` (minimum 19 agent calls for one phase, realistically three
  phases). It is the heavier choice: Rust and TypeScript pairing, shared fixtures and parity tests, and a
  `studio-core` change, all in one mission.
- **(C) Interim TypeScript-only types (not recommended).** Build #77 and #78 now, with shell-local capability and
  tool types that #73 later reconciles. This contradicts #73's purpose ("one typed vocabulary ... before screens
  start depending on either implementation") and risks a one-sided contract.

### Q2: the Ocelle frame (#14)

#77 requires `ocelle-app-shell`, `ocelle-top-bar`, `ocelle-nav-item` and `ocelle-drawer`, and forbids a parallel
reimplementation of #14, which has not started.

- **(a) Wait for #14.** #77 starts after #14 lands. This is cleanest, but it stacks #10 and #14 in front.
- **(b) Fold #14 in.** Larger, and it pulls in every layout and tier story of the existing shell.
- **(c) Current frame, Ocelle content.** Add the settings destinations, the gear and the settings sidebar
  (`ocelle-context-sidebar`, `ocelle-nav-item`) inside the existing `sk-mission-shell` frame and its existing tiers.
  #78's screen uses Ocelle elements throughout (constitution V). #77's clauses about the frame elements move to #14,
  which migrates the settings entries along with the rest. Faster, but the operator has to accept that part of
  #77's acceptance criteria is deferred.

No recommendation between (a) and (c) without knowing #14's schedule. Choose (b) only if #14 is wanted now anyway.

**Not architectural (FR-018):** in options (A) and (C), the mission moves no responsibility across the screen,
shell, host or core boundary and changes no dependency direction between units. Routing stays in the shell and I/O
stays out of packages. Option (B) touches `contracts/` and is a `cross-runtime-contract` mission.

The frontmatter `areas` and `semver: minor` describe option (A): new routes, a new `ShellHost` capability use and a
new element, all additive. `class` is `-` until the operator decides.

## Scope

In scope (whatever the answers):

- **#77:** typed settings destinations in `packages/mission-shell/src/core/routes.ts`, covering parse, format,
  deep links, the unknown-route fallback and absent-project handling. Close/back with restore of the prior
  destination and focus. Push and replace without duplicate `routeChanged` calls, tested with a synchronous
  callback. Gear and sidebar mounted according to host capability, with fixture content for unfinished sections,
  hidden in live builds. Existing project and mission routes, and the dashboard restriction on project selection,
  stay intact. Top-bar and drawer stories at 1280, 900 and 390 CSS pixels.
- **#78:** one External tools element in `packages/mission-ui/src/elements/` (Studio naming per constitution VI),
  with the SET-03 and SET-04 stories plus the collapsed, error, testing, saved and read-only stories. Draft, test,
  apply and reset states, stale-result rejection by request identity, one expanded row, a single announcement, and
  shell intent mapping to fixture host responses. Interaction tests use a controllable deferred host response.
  `pnpm lint:no-io` and `pnpm manifest:check` must pass.

Out of scope: #73 (unless Q1 is answered B), #14 and #10 (unless Q2 is answered b), host or Tauri wiring (#79, #85,
missions 016 and 017), persistence (#75), discovery (#76), dashboard tool health (#80), and the content of the other
settings screens (#81, #83, #86, #87). Turning on #69's browser project is also out of scope: it is a dependency
whose state must be reported, not fixed here.

## Risks and open questions

- **Q1 and Q2 above** block the spec.
- **Dormant browser tests (#69).** Keyboard, focus and interaction evidence for #77 and #78 may not run in CI until
  #69 lands. The mission must report which checks actually ran.
- **Fixture versus live.** Fixture stories do not prove either host works. Hidden-in-live-build destinations need
  a build-time or capability switch that is not a second router.
- **Dashboard read-only.** Suppressing mutating controls must be capability-driven and verified by keyboard
  reachability, not just hidden visually (#78 acceptance criterion).
- **Moving base.** Missions 016 and 017 (PR #127, PR #128) may change `ShellHost` expectations before this mission
  starts. Recheck at spec time.
