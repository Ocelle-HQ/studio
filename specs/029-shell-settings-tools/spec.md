# Feature Specification: Settings navigation and the External tools screen in the Studio shell

**Feature Branch**: `claude/029-shell-settings-tools`

**Created**: 2026-12-30

**Status**: Draft

**Input**: User description: "Mission shell-settings-tools per triage 029, after #73 (triage 030) lands: #77 (settings
gear in the top-bar-actions slot, one settings sidebar built from Ocelle elements inside today's sk-mission-shell frame
and tiers, typed settings destinations with parse/format, deep links, unknown-route fallback, close/back with
destination and focus restore, no duplicate routeChanged on replace, capability-mounted actions) and #78 (SET-03/04
External tools screen on Ocelle elements with healthy and degraded stories, path draft/test/apply/reset states,
stale-result rejection, dashboard read-only), fixture host only, consuming #73's vocabulary unchanged; the Ocelle frame
clauses of #77 move to #14; no host or Tauri wiring (#79, #85), no persistence (#75), no discovery (#76)."

## Background

The Studio shell (`packages/mission-shell`) already routes between the project, mission and picker layouts, owns the
host interface (`ShellHost`) and the refresh policy, and shows its screens through the accepted `sk-mission-shell`
frame from `packages/mission-ui`. The story frame draws a settings gear, but nothing behind it: there is no settings
destination, no settings sidebar and no screen for the external tools Studio depends on.

This mission adds both, for the two hosts at once, against the fixture host only:

- **#77**: a real navigation path into Settings and back out again, with one settings sidebar.
- **#78**: the External tools screen (designs SET-03 "available" and SET-04 "needs attention" in
  `docs/design/settings/`), which shows each tool's active binary, its source and the impact of a failure, and on the
  desktop lets a developer set, test, apply and reset a custom path.

**Prerequisite: mission 030 (#73).** The typed vocabulary this mission consumes is the "Consumer surface for mission
029" table of `specs/030-tool-vocabulary/spec.md` as approved with 030's plan at commit `ec3df333` (spec amendments
FR-024, FR-027 to FR-030 and US5 scenarios 10 to 12; contract `contracts/settings-vocabulary.md` § Entry points and
failures, § Host enforcement; not yet merged). It provides: the host capability names (`settings.read`,
`settings.write`, `tools.observe`, `tools.scan`, `tools.test`, `tools.browse`, `tools.edit-path`,
`diagnostics.read`) read through one guarded entry point that falls back to the empty set; the tool observation and
inventory (at most one row per known tool, 030 FR-018) with derived totals and viewing impact; the preferences
snapshot with the device-owned `tools.<id>.customLocation`; per-row permitted actions and the shared "offer this
action?" function (030 FR-017); the six `studio-` intents (`studio-tool-test`, `studio-tool-browse`,
`studio-tools-rescan`, `studio-settings-patch`, `studio-open-setup-guidance`, `studio-open-diagnostics`); the request
envelope with project binding, typed results and the late-result helper. At `ec3df333` this spec relies on:

- the failure code `not-permitted` (030 FR-029, FR-030, US5 scenario 10): the host refused a request outside its
  declared capabilities. It is distinct from `capability-missing`, which means the shell refused without calling the
  host;
- a host whose capabilities lack `tools.edit-path` omits the snapshot's device scope and every observation location
  (so the dashboard shows no paths); the shell's guarded entry point turns a violation into `malformed-answer` (030
  FR-030, US5 scenario 11);
- the apply entry point takes a patch without a project identity and fills it from the request envelope (030 FR-027,
  US5 scenario 12); FR-024's patch validation runs in the entry point before the host is called;
- the apply entry point answers `capability-missing` for a patch that sets or resets a `tools.<id>.customLocation`
  field when the resolved capabilities lack `tools.edit-path`, matching the offer rule of 030 FR-017 (operator answer
  "yes" to 030's open question OQ-1, relayed to this mission);
- the guarded settings entry points live in the shell settings module (`packages/mission-shell/src/settings/`, per
  030's contract), outside the shell core, and are re-exported from `@moes-media/mission-shell/shell`; this mission
  uses them from there, not from the core;
- one pure result validator, the same in Rust and TypeScript, which the entry points call.

This mission uses that vocabulary unchanged and adds no contract field, intent, capability name, failure code or
`ShellHost` member of its own. Should the delivered 030 contract differ from `ec3df333`, this spec follows the
delivered contract and the plan records the difference. Settings destinations, route parsing, the sidebar and the
screens are this mission's (030's spec says so).

**Frame decision (triage 029, Q2 = c).** The gear goes into the existing top-bar actions of today's `sk-mission-shell`
frame and the settings sidebar into its sidebar region, built from Ocelle elements, using today's expanded, collapsed
and mobile tiers. Moving the frame onto `ocelle-app-shell`, `ocelle-top-bar` and `ocelle-drawer`, Ocelle's own tier
names and the re-check of the layout on that frame belong to #14, which received those clauses of #77.

## User Scenarios & Testing *(mandatory)*

The users are developers running Studio on the desktop or in the read-only dashboard, and keyboard and screen reader
users of either.

### User Story 1 - Enter Settings from anywhere and get back where I was (Priority: P1)

A developer deep inside a mission (say, the work-package board with a package focused) opens Settings from the top
bar, moves between settings sections, and closes Settings. They land on the same mission screen, and keyboard focus
returns to the control they opened Settings with (normally the top-bar Settings action). Browser or host Back and Forward step through the same places, and the host
hears about each route change exactly once.

**Why this priority**: Without a real path in and out, no settings screen is reachable, and losing one's place in a
mission to visit Settings is the main cost #77 removes.

**Independent Test**: With the shell's logic and integration tests on the fixture host, mount a nested mission
destination, activate the Settings action, switch sections, close, and check the destination, the focused element and
the exact sequence of host route notifications, including with a host whose route callback re-enters the shell
synchronously.

**Acceptance Scenarios**:

1. **Given** a nested mission destination with focus on a control in it, **When** the developer activates Settings,
   switches to another settings section and then closes Settings, **Then** the shell shows the original mission
   destination and focus is on the element that was focused when Settings was entered (for entry by the Settings
   action, that action, which stays mounted), or, if that element no longer exists or cannot take focus, on the main
   content region.
2. **Given** the developer has moved Mission → Settings (External tools) → Settings (Appearance), **When** they go Back
   twice and Forward once, **Then** each step shows the matching destination, and the host is notified of no route
   twice for the same step.
3. **Given** a host whose route-changed callback synchronously sets the same route back on the shell, **When** any
   settings navigation or replace happens, **Then** no second notification follows for that route and no loop occurs.
4. **Given** the developer entered Settings from a deep link with no earlier destination in this session, **When**
   they close Settings, **Then** the shell shows the default destination for the mode and project state.
5. **Given** Settings is open, **When** the developer presses Escape with the settings sidebar drawer open at the
   mobile tier, **Then** the drawer closes and focus returns to the control that opened it; Settings itself stays
   open.
6. **Given** Settings was entered from a mission destination, **When** the developer closes it with the top-bar
   Settings action (exposed as pressed while Settings is open), or with the sidebar's "Back to missions" item, by
   keyboard, **Then** both give the result of scenario 1, and the return point is cleared.
7. **Given** Settings was entered from a mission destination and the developer is on the first settings destination,
   **When** they go Back, **Then** the mission destination is shown with focus restored as on close, and the return
   point is cleared; **When** they then go Forward, **Then** Settings is shown again and the mission destination and
   the control focused when Forward was used become the new return point.

---

### User Story 2 - Every settings route resolves to something valid (Priority: P1)

A developer follows a stale or hand-edited settings link, opens Settings with no project open, or uses a host that
cannot do everything. Studio never shows a blank screen: it shows the nearest valid destination.

**Why this priority**: Settings routes arrive from deep links and hosts, which are untrusted input. A blank screen or a
thrown error here would break navigation for both hosts.

**Independent Test**: Route round-trip tests (format then parse gives back the same destination; parse of any string
never throws) plus integration tests for each fallback case on the fixture host.

**Acceptance Scenarios**:

1. **Given** any settings destination, **When** it is formatted to a route and parsed back, **Then** the same
   destination results.
2. **Given** an unknown settings route (an unknown section, an extra segment, a trailing slash, bad percent-encoding),
   **When** it is opened, **Then** the shell shows the settings landing section, replaces the route with that
   section's canonical route once, and shows no error.
3. **Given** a deep link to one tool on the External tools section, **When** it is opened and the first accepted
   inventory of the visit has a row for that tool, **Then** External tools is shown with that tool's row expanded and
   the route is kept, with no notification; **Given** a known tool that the inventory has no row for, **Then** no row
   is expanded and the route is kept; **Given** the tool id is not one of the known tools, **Then** External tools is
   shown with no row expanded and the route is replaced with the section's canonical route.
4. **Given** no project is open, **When** the developer opens Settings or a project-section route, **Then** the
   application sections are usable, the project group is not shown, and a project-section route falls back to the
   settings landing section.
5. **Given** a host whose capability document is absent, malformed or throws (resolved to the empty set), **When** a
   mission mounts, **Then** no Settings action is mounted, a settings route falls back to the shell's ordinary default
   destination, and every existing route behaves as before.
6. **Given** the mission service is offline (the connection banner shows), **When** the developer opens Settings,
   **Then** the application sections still render.
7. **Given** a startup deep link to External tools and a host whose capabilities answer is held back by the test,
   **When** the shell mounts, **Then** Settings shows a loading state, no Settings action is mounted yet, and no route
   notification is sent; **When** the answer then grants `tools.observe`, **Then** External tools is shown with no
   route notification; **When** it instead resolves to the empty set, **Then** the shell shows its ordinary default
   destination with one replace notification.
8. **Given** External tools is shown from a deep link to tool A, **When** the developer collapses A's row or expands
   another row, **Then** the route stays the one naming A and no route notification is sent; **When** the host then
   sets the route naming tool B (or Back and Forward move between the two), **Then** B's row is expanded, no other row
   is, and the inventory and snapshot are not read again.

---

### User Story 3 - See which tools Studio uses and whether they work (Priority: P1)

A developer opens Settings → External tools and sees Git, Spec Kitty CLI, Mission Status and Spec Kit CLI as named
rows (each one the host's inventory reports). Each row says the tool's role, its detected version when known, a
labelled status, where the binary came from, and whether viewing missions is affected. Totals at the top agree with the rows, and the last completed scan is shown.
When something is wrong (SET-04), a missing required service, an incompatible CLI and a missing optional CLI read
differently in text, not only in colour, and, where the Diagnostics section is offered, the missing service links to
Diagnostics. (The setup guidance link of SET-04 is left out of this mission until a guidance target exists, #85 or
#81.)

**Why this priority**: This is the read-only value of #78, and it is all the dashboard ever shows.

**Independent Test**: Render the screen element in its stories from the fixture inventories (healthy, degraded,
partial scan, fewer than four rows, never scanned, scanning, permission denied, untested, optional only) and in the
loading and error view states, and assert the visible text, accessible names and totals; mount it inside the shell on the fixture host to
check when the inventory is read.

**Acceptance Scenarios**:

1. **Given** the healthy fixture inventory, **When** the screen renders, **Then** four rows show as available with
   role, version, automatic source and "viewing not affected", and the totals read four available.
2. **Given** the degraded fixture inventory and a shell with in-development sections enabled and `diagnostics.read`
   granted, **When** the screen renders, **Then** the missing required service, the incompatible CLI and the missing
   optional CLI each carry a distinct status label and a distinct sentence about viewing impact; the missing service
   row offers a "Diagnostics" link and no setup guidance link; a missing Spec Kit CLI explains that missions are read
   from files only.
3. **Given** a partial rescan result, **When** the screen renders, **Then** the totals equal the counts of the rows
   shown and the last completed scan is the one the inventory names.
4. **Given** an inventory that was never scanned, is scanning, or has a row whose reason is "permission denied" or
   whose availability is "untested" or "pending", **When** the screen renders, **Then** each state has its own
   labelled presentation and none is shown as available.
5. **Given** the screen, **When** a keyboard user expands one row and then another, **Then** only one row is expanded
   at a time, focus stays on the activated row header, and no tool test is requested by expanding.
6. **Given** the degraded fixture inventory and the live default (in-development sections disabled), **When** the
   screen renders, **Then** the missing service row shows no Diagnostics link and no setup guidance link, and its
   status and viewing impact text are unchanged.
7. **Given** a fixture host whose inventory answer is held back, **When** the developer opens External tools,
   **Then** the shell sends one inventory read and the screen shows its loading state, not the "never scanned"
   presentation; **When** the read fails, **Then** the screen shows its error state with the text for that failure
   (FR-038).
8. **Given** the dashboard capability set (no `tools.edit-path`) and the dashboard fixture inventory, **When** the
   screen renders, **Then** each row shows its source without a location, and no saved custom path is shown.
9. **Given** an accepted inventory with rows for three of the four known tools (for example scan state `partial`
   with no Spec Kit CLI row), **When** the screen renders, **Then** it shows exactly those three rows, in the known
   tools' order, with no row and no placeholder for the fourth tool; the totals add up to three; and the partial scan
   state is labelled (FR-015).

---

### User Story 4 - Set a custom path, test it and apply it on the desktop (Priority: P2)

On the desktop a developer switches one tool from Automatic to Custom path, types or browses to a location (a draft,
separate from the saved value), tests the connection, and applies it. Apply becomes available only once Test
connection has succeeded for that exact draft (operator answer to SPEC-2-03). The screen says which scope the change
affects (this device) before Apply. Reset returns the tool to automatic resolution. A failed test, a failed apply or a
cancelled browse never changes the saved path and never silently picks a fallback.

**Why this priority**: The desktop's editing value. It depends on Stories 1 and 3 and on the fixture host's answers.

**Independent Test**: Interaction tests on the screen inside the shell with a fixture host whose answers to test,
browse and apply are deferred and resolved or rejected by the test, asserting each intent with its exact payload, the
draft and saved values, the focus and the single announcement.

**Acceptance Scenarios**:

1. **Given** a tool in Automatic mode, **When** the developer chooses Custom, enters location A and activates Test
   connection, **Then** one test request for A is sent, the row shows a testing state, Test cannot be submitted again
   for A while it is pending, Apply is not submittable while it is pending, and the result is announced once when it
   arrives.
2. **Given** a pending test of location A, **When** the developer changes the draft to B before A's result arrives,
   **Then** B shows as untested and Test is available for B; A's late result does not mark B as tested or valid,
   whether or not a test of B was sent; **When** a test of B is sent, **Then** A's answer is dropped and B's answer is
   the one applied.
3. **Given** a draft location, **When** the developer opens Browse and cancels the picker, **Then** the draft and the
   saved path are unchanged and nothing is announced; **When** the picker fails instead, **Then** the draft and the
   saved path are unchanged and the row shows the failure (FR-038).
4. **Given** a draft location that passed Test connection, **When** Apply fails, **Then** the saved path and the
   effective source are unchanged, the draft and its successful test are kept (so Apply stays available for it), and
   the failure is announced once.
5. **Given** a draft location that passed Test connection, **When** Apply succeeds, **Then** the success is announced
   once, the draft is cleared, and the shell reads the inventory and the snapshot again; once those answers are accepted, the row shows the saved
   custom path from the snapshot and the effective source from the inventory.
6. **Given** a tool with a saved custom path, **When** the developer activates Reset to automatic, **Then** a patch
   resetting that tool's device-scoped custom location is sent; on success the shell reads the inventory and the
   snapshot again, and once those answers are accepted the row shows no saved custom path and an automatic source.
7. **Given** the developer activates Rescan, **When** the host answers with an inventory, **Then** the rows and totals
   update together; **When** Rescan is activated again while the rescan is pending, **Then** no second request is
   sent; **Given** an inventory read issued after the rescan (for example after an apply) is answered first, **When**
   the rescan answer arrives, **Then** it is ignored and the newer inventory stays shown.
8. **Given** a tool in Custom mode, **When** Browse succeeds with location C, **Then** C becomes the draft, the saved
   path is unchanged, and the draft shows as untested.
9. **Given** a successful Apply, **When** the inventory or snapshot read that follows fails, **Then** the draft stays
   cleared, the row keeps showing the last accepted source and saved value, and the screen shows the read failure
   (FR-038); leaving and re-entering External tools reads both again.
10. **Given** a draft location, **When** the test answer succeeds with an observation that is not `available` (for
    example `incompatible`), **Then** the row shows the draft as not valid, with the observation's status and reason,
    the saved path is unchanged, and Apply stays unavailable.
11. **Given** an Apply or Reset pending on one row, **When** the developer tries Apply or Reset on any row, **Then**
    no second device-scope patch is sent until the first settles.
12. **Given** a tool in Custom mode with draft location A, **When** A is untested, its test is pending, or its test
    failed (a failure result or an observation that is not `available`), **Then** Apply is not submittable and no
    patch can be sent; **When** the test of A succeeds with an `available` observation, **Then** Apply becomes
    submittable; **When** the developer then edits the draft (typing, or a successful Browse) to B, even back to A
    afterwards, **Then** Apply is not submittable again until a test of the current draft succeeds.
13. **Given** the accepted snapshot holds a device-scope custom location for a tool, **When** its row is first
    expanded in the visit, **Then** the row is in Custom mode with an empty draft and shows the saved custom location;
    **Given** no saved custom location, or a saved value that is unknown (no accepted snapshot), **Then** the row is
    in Automatic mode.

---

### User Story 5 - The dashboard shows tool health but offers no way to change it (Priority: P2)

In the dashboard, a keyboard user opens External tools. They can read and expand every row, but there is no edit,
browse, test, apply, reset or rescan control to reach, and no mutating or probing intent can be dispatched from the
screen. Binary configuration belongs to the host.

**Why this priority**: The dashboard must stay read-only (design README: never accept an executable from a browser
client); hiding controls is not enough.

**Independent Test**: Render the screen with the dashboard capability set and the dashboard fixture inventory; tab
through every focusable element; assert none is a mutating or probing control; dispatch each mutating intent at the
shell from the screen's position and assert the shell sends no host request.

**Acceptance Scenarios**:

1. **Given** the dashboard capability set, **When** a keyboard user tabs through the External tools screen, **Then** no
   focusable element offers editing, browsing, testing, applying, resetting or rescanning.
2. **Given** the dashboard capability set, **When** a mutating or probing intent reaches the shell anyway, **Then** the
   shell sends no host request for it and shows nothing for it.
3. **Given** a row whose permitted actions or the host's capabilities do not allow an action (per the shared "offer
   this action?" function), **When** the screen renders on the desktop, **Then** that action's control is not shown.

---

### User Story 6 - The settings sidebar works at every width (Priority: P3)

At 1280, 900 and 390 CSS pixels, in light and dark themes, the settings sidebar groups General, Appearance, External
tools and Diagnostics under "Application", and Project settings and Dashboard layout under the open project. The
current section is identifiable by a visible marker and an accessible name, even when the sidebar is collapsed.

**Why this priority**: Layout polish over Stories 1 to 5; the stories and checks prove #77's third acceptance
criterion on today's frame.

**Independent Test**: Stories of the shell frame in Settings at the three widths and both themes, with interaction
tests for keyboard activation, the current-item marker and accessible name, Escape on the drawer, and the absence of a
second sidebar or horizontal page scroll.

**Acceptance Scenarios**:

1. **Given** each of the three widths, **When** Settings is open, **Then** exactly one sidebar region is present, the
   page has no horizontal scroll, and the current section has a visible marker and is exposed as current to
   assistive technology.
2. **Given** the collapsed tier, **When** a keyboard user moves through the settings items, **Then** each item has an
   accessible name and activates with Enter.
3. **Given** the mobile tier, **When** the settings drawer is open and Escape is pressed, **Then** it closes and focus
   returns to its opener.

### Edge Cases

- Settings is entered from the project picker (desktop, no project): close returns to the picker, and the sidebar's
  close item reads "Back to projects" (FR-031).
- The project closes while Settings shows a project section: the shell falls back to the settings landing section
  with one replace notification.
- The host's capabilities allow observing tools but not reading settings (or the reverse): only the sections the
  capabilities allow are offered; a route to another section falls back to the first offered section, or to the
  default destination when none is offered.
- A result arrives for a project that is no longer open, or for a request the shell no longer waits for: the
  late-result helper drops it and nothing changes on screen.
- The open project changes while External tools is shown: pending project-bound requests (inventory and snapshot
  reads, tests, rescan) stop showing as pending, since their answers will be dropped; accepted test results are
  cleared (the drafts stay, untested, so Apply is unavailable until they are tested again); the shell reads the
  inventory and the snapshot again. Pending browse and device-scope patches are project-independent and continue.
- The host never answers the capabilities request: Settings stays in its loading state (FR-033). 030 defines no
  timeout, and this mission adds none.
- A host sends a location or a device scope although it does not grant `tools.edit-path`: the guarded entry point
  answers `malformed-answer`, shown as a read failure (FR-038); no path is shown.
- Test is activated twice quickly: one request is sent.
- Apply is activated while a test of the draft is pending: it cannot be, because Apply is not submittable while a
  test is pending (FR-018); a test result for a superseded draft is ignored (FR-037).
- An empty draft in Custom mode (nothing typed or browsed yet, or the text cleared): Test connection and Apply are
  not submittable, and no request is sent.
- A relative draft (for example `git` or `./bin/git`): the screen emits Test connection with the draft unchanged as
  the candidate (it does not judge it, FR-025); the shell's decode (FR-020) refuses the candidate as `invalid-value`,
  sends no host request, and the row shows `invalid-value` (test) (FR-038) and the draft as not valid, so Apply stays
  not submittable.
- The inventory has no row for one of the known tools (a partial or never-completed scan): that tool has no row and
  counts in no total (FR-014); a route naming it opens External tools with no row expanded (FR-003).
- The developer switches back from Custom to Automatic with an unapplied draft: the draft is discarded without a
  request, and the saved value is unchanged.
- A location with spaces or non-ASCII characters: shown and sent as one value, unchanged.
- Long values at the mobile tier (390 CSS pixels): a long custom location, a long version string and a long project
  name in the sidebar's project group label wrap or truncate with the full value still available to assistive
  technology, and the page gains no horizontal scroll.
- An in-development section is reached by route in a build that hides in-development sections: it falls back to the
  settings landing section.
- The dashboard opens a project-section route: the dashboard's existing restriction on project selection still holds.

## Requirements *(mandatory)*

### Functional Requirements

**Navigation and routes (#77)**

- **FR-001**: The shell MUST define typed settings destinations for the sections General, Appearance, External tools
  (optionally naming one tool, whose row is expanded on arrival, FR-041), Diagnostics (optionally with one tool
  named), Project settings and Dashboard layout, with format and parse functions such that parse(format(d)) = d for every valid settings destination.
- **FR-002**: Parsing any route string MUST never throw. The **settings landing section** is the first offered section
  (FR-008, FR-011, project state) in sidebar order: General, Appearance, External tools, Diagnostics, Project settings,
  Dashboard layout; when no section is offered, it is the shell's ordinary default destination. An unknown settings
  route, or a route to a section that is not offered, MUST resolve to the settings landing section, and the shell MUST
  announce the canonical route to the host once, as a replace.
- **FR-003**: A deep link MUST be able to name one tool on External tools, and one tool on Diagnostics. An unknown tool
  id MUST resolve to the same section with no tool, with one replace notification. A known tool id is a valid
  destination even when the inventory has no row for that tool: the route is kept, with no notification, and no row
  is expanded (FR-041).
- **FR-004**: Settings MUST be one more destination of the existing router: no second router, history or route state.
  Existing project, mission and picker routes, their canonical forms and the dashboard's restriction on project
  selection MUST stay unchanged, and every pre-existing shell test MUST pass unchanged, except the amendments the
  plan names, which are of exactly three kinds: (1) assertions that pin the exact set of screens, layouts, shell
  options or mounted-handle members are extended with this mission's settings members; (2) the pinned signature of
  the mounted handle's `setClient` gains one trailing optional parameter, the project id, with the existing
  parameters, their order and their meaning unchanged; (3) a pre-existing guard that forbids view sources from
  referencing a settings entry point allows exactly one named import edge, from the shell's view root to the
  settings session, and keeps forbidding every other edge. Every other assertion of those tests stays as it is.
- **FR-005**: The shell MUST remember the destination and the focused element that were current when Settings was
  entered from outside Settings (for entry by the Settings action, the focused element is that action). Closing
  Settings (FR-031) MUST return to that destination and restore focus to that element when it is still connected and
  can take focus, otherwise to the main content region; with no remembered destination it MUST go to the default
  destination.
- **FR-006**: Every settings navigation MUST follow the existing route notification rules: a push for a move to
  another destination, a replace for a coercion or fallback, never a notification for a host-set route that is already
  canonical, and never a second notification when the host's callback synchronously sets the route it was just told.
- **FR-007**: When no project is open, the application sections MUST be usable and the project group MUST NOT be
  offered; a project-section route MUST fall back to the landing section.
- **FR-031**: Settings MUST be closable in two ways, both present at every tier and both performing the close of
  FR-005: (a) the top-bar Settings action keeps the accessible name "Settings" and is a toggle: exposed as pressed
  while Settings is open and as not pressed otherwise, so activating it while Settings is open closes Settings (its
  name does not change, so assistive technology never announces a "close" name together with a pressed state);
  (b) the settings sidebar ends with a "Back to missions" item (SET designs), named "Back to projects" instead when
  closing would go to the project picker (Edge Cases: entered from the picker, or the default destination is the
  picker). The Settings action MUST be reachable in tab order at every tier. The sidebar item MUST be reachable in
  tab order at the expanded tier, and at the collapsed and mobile tiers once the flyout or drawer is open (FR-009).
  Both MUST have those accessible names. The Settings action (a button) MUST activate with Enter and with Space; the
  sidebar item is a navigation link and MUST activate with Enter, as links do. Escape MUST NOT close Settings (it
  closes only an open drawer or flyout, US1 AS5).
- **FR-032**: The return point MUST be cleared whenever the shell arrives at a destination outside Settings, by close,
  host or browser Back, a host-set route or an intent. Focus MUST be restored as in FR-005 when that destination is
  the return point's destination (so Back from the first settings destination behaves like close); otherwise focus
  goes to the main content region. Arriving in Settings from outside it by any means (including Forward
  and a host-set route) remembers a new return point: the destination and the focused element current at that moment.
- **FR-033**: A settings route that arrives before the first capability resolution (030 FR-010) settles, or a
  project-section route that arrives before the shell knows whether a project is open, MUST wait for that: meanwhile
  Settings shows a loading state, no settings section is offered, and no route notification is sent. Once resolved,
  the route is resolved by FR-002 exactly once (no notification when it is canonical, one replace when it falls back).
  Routes outside Settings are unaffected and do not wait.

**Settings action and sidebar (#77)**

- **FR-008**: The Settings action MUST be mounted in the top-bar actions of today's frame only when the section offer
  (Key Entities: resolved capabilities, project state and the in-development switch) contains at least one section.
  Which sections the capabilities allow MUST come from the resolved capabilities (030 FR-008, FR-010) as documented in
  the plan's section-to-capability table; an empty capability set offers none. When the offer changes (for example a
  project opens or closes), the action MUST be mounted or removed to match; if the offer becomes empty while Settings
  is shown, the route falls back per FR-002 (the default destination, one replace notification). For example, a host
  granting only `settings.read` in the live default offers no section, so no Settings action is mounted.
- **FR-009**: Settings MUST show one settings sidebar in today's sidebar region, grouping General, Appearance, External
  tools and Diagnostics under "Application" and Project settings and Dashboard layout under the open project. It MUST
  use today's tiers: in the sidebar at the expanded tier, as a flyout at the collapsed tier, as a drawer at the mobile
  tier. No second sidebar MUST appear at any tier.
- **FR-010**: The current settings section MUST have a visible marker and be exposed as current to assistive
  technology at every tier, and every item MUST have an accessible name when collapsed.
- **FR-011**: Sections still in development (General, Appearance, Diagnostics, Project settings and Dashboard layout
  in this mission) MUST show static placeholder content, or content that the mounting story or test supplies through
  the testing entry, and never 030 fixture data imported at runtime (030 FR-007). They MUST be offered only when the
  shell is mounted with in-development sections enabled; with them disabled (the default, as in a live build) they
  are not offered, their routes fall back per FR-002, and links to them are not rendered (FR-016).
- **FR-012**: Settings MUST be built on Ocelle elements inside today's `sk-mission-shell` frame. If the frame needs a
  new layout value or slot for Settings, the change MUST be additive and recorded in the element's manifest and
  changelog; rebuilding the frame on Ocelle's app shell is out of scope (#14).
- **FR-034**: The Settings action, the settings sidebar and the close controls MUST be composed by the shell from Ocelle
  elements and handled by the shell's existing routing; they MUST emit no new `studio-` event. If the plan finds that
  one is needed, that is a new intent under FR-030 and returns to triage.

**External tools screen (#78)**

- **FR-013**: The External tools screen MUST be one element (Studio naming, constitution VI) that takes as data the
  tool inventory, the saved custom locations (from the snapshot, FR-035), the resolved capabilities, its view state
  (`loading`, `error`, `empty`, `ready`, constitution I), the failure to show for the reads (FR-038), the tool to
  expand on arrival (FR-041) and its transient editing state, and reports every user action as an intent; it MUST
  perform no I/O. Healthy and degraded presentations MUST be the same element with different data.
- **FR-014**: The screen MUST render one named, expandable row per row of the accepted inventory, in the known
  tools' order (Git, Spec Kitty CLI, Mission Status, Spec Kit CLI). 030 FR-018 allows at most one row per known tool,
  so an inventory can have fewer than four rows (for example a partial scan); a known tool the inventory has no row
  for MUST get no row and no placeholder, and counts in no total. Each row shows role, detected version when known,
  a labelled status, the source of the active binary, its location only when the observation carries one, and the
  derived viewing impact in text. The screen MUST show the inventory's totals and last completed scan, taken from the
  030 vocabulary's derived values, never computed differently by the screen; the totals therefore add up to the
  number of rows shown. With capabilities that lack `tools.edit-path` (the dashboard), observations carry no location
  and the snapshot no device scope (030 FR-030 at `ec3df333`), so no path is shown.
- **FR-015**: The screen MUST give each of these states its own labelled presentation: loading (view state `loading`:
  no inventory accepted yet), read failed (view state `error`: the read failed and no inventory is shown), never
  scanned (view state `empty`: an accepted inventory with scan state `never`), scanning (scan state `running`),
  partial scan, permission denied, untested, pending, unavailable required tool, incompatible tool, unavailable
  optional tool. Loading and read failed MUST NOT look like a scan state. Status MUST be conveyed by text as well as
  colour.
- **FR-016**: A missing Spec Kit CLI MUST explain that missions are read from files only. A row MUST render a
  Diagnostics link (emitting `studio-open-diagnostics` with the row's tool id) only when the row's permitted actions
  list `open-diagnostics` (030 FR-017, through the shared "offer this action?" function) and the Diagnostics section is
  offered (FR-008, FR-011): so not in the live default. In this mission no row renders a setup guidance link, even when
  its permitted actions list `open-setup-guidance`, until a guidance target exists (#85 or #81).
- **FR-017**: At most one row MUST be expanded at a time. Expanding or collapsing a row is internal to the screen: it
  MUST NOT emit any intent to the host or event to the shell, MUST NOT change the route or send a route notification, and MUST keep focus on
  the row's header.
- **FR-018**: On a host whose capabilities and the row's permitted actions allow it (by the 030 "offer this action?"
  function), the expanded row MUST offer Automatic or Custom path, a draft location separate from the saved value,
  Browse, Test connection, Apply and Reset to automatic, and MUST state the affected scope (this device) before Apply.
  A control whose action is not offered MUST NOT be rendered. The Rescan control is not a row action: it MUST be
  rendered only when the resolved capabilities grant `tools.scan`.
  Apply (Custom mode only; it stores the draft location) MUST be submittable only when the row holds an accepted
  successful test of the current draft: a test result whose candidate equals the draft (FR-037) and whose
  observation is `available`. It MUST NOT be submittable while the draft is untested, while a test of the row is
  pending, after a failed test (FR-023), or while a device-scope patch is pending (FR-040). Any edit of the draft
  (typing, clearing, a successful Browse, a switch of mode) makes Apply not submittable again, even if the draft
  returns to a value tested earlier; only a new successful test of the current draft makes it submittable. A failed
  apply keeps the draft and its successful test, so Apply stays submittable. Test connection and Apply MUST NOT be
  submittable for an empty draft in Custom mode. A control that is rendered but not submittable MUST be exposed as
  unavailable to assistive technology. Reset to automatic does not depend on a test. Only the screen sees edits of
  the draft, so the screen alone applies the edit rule above. The shell MUST send no patch for an Apply intent unless
  the intent's location equals the candidate of the row's latest accepted test, that test answered with an
  `available` observation, no newer test of that tool was issued since, and no device-scope patch is pending; it
  shows nothing for a refused Apply.
  When a row's editing state is created (its first expansion in the visit), its mode MUST be Custom with an empty
  draft when the accepted snapshot holds a device-scope `tools.<id>.customLocation` for the tool, and Automatic
  otherwise, including when the saved value is unknown (FR-035). The mode follows the snapshot only, never the
  observation's source; later reads do not change the mode of an existing editing state, except that a successful
  reset sets it to Automatic.
- **FR-019**: Browse, Test connection, Apply, Reset and Rescan MUST emit the 030 intents (`studio-tool-browse`,
  `studio-tool-test`, `studio-settings-patch` for apply and reset of the device-scoped custom location,
  `studio-tools-rescan`) with the exact payloads 030 defines (a patch detail never carries a project identity), as
  bubbling, composed events.
- **FR-020**: The shell MUST first decode each intent detail with 030's intent decoder, before any capability check
  or host request. A detail that does not decode MUST be refused with no host request and nothing shown, except a
  `studio-tool-test` detail whose candidate location is not an absolute location (030 decodes it as
  `invalid-value`): the shell sends no request and the row shows `invalid-value` (test) (FR-038). The shell MUST map
  each decoded intent to the matching guarded host entry point of 030's shell settings module (`@moes-media/mission-shell/shell`, not the shell core) with a request envelope (030 FR-025 to
  FR-028; the apply entry point takes the patch without a project identity and fills it from the envelope), and MUST
  hand the result back to the screen only after the 030 late-result helper accepts it. A result for a superseded
  request or a project that is no longer open MUST change nothing; a test result for a superseded draft MUST change
  nothing (FR-037).
- **FR-021**: A repeat activation is the same action on the same row with the same candidate (for Test and Apply, the
  same draft mode and location). While an action is pending, a repeat activation MUST NOT send a second request. Once
  the draft changes, Test MUST be available for the new draft (unless it is empty, FR-018), and a test of it
  supersedes the pending one (030's late-result helper then drops the earlier answer). Rescan is not per row: while a
  rescan is pending, Rescan MUST NOT send a second request.
- **FR-022**: Each test, apply, reset or rescan that completes during the External tools visit it was issued in MUST
  be announced once to assistive technology, whether it succeeded or failed; superseded or dropped results, results
  that arrive after their visit ended (FR-035), an ignored browse answer (FR-023) and a cancelled browse MUST NOT be
  announced.
- **FR-023**: A failed test, a failed or cancelled browse, and a failed apply or reset MUST leave the saved path and
  the effective source unchanged and keep the draft; no failure MUST select a fallback location. A failed test is
  either a failure result or a successful answer whose observation is not `available`; the row then shows the draft
  as not valid, with the failure text (FR-038) or the observation's status and reason, and Apply stays not
  submittable (FR-018). A successful test with an `available` observation shows the draft as tested and makes Apply
  submittable for it (FR-018). A successful browse MUST make the returned location the draft, untested, and leave
  the saved path unchanged, when the row is still in Custom mode and its draft has not been edited since the browse
  was issued; otherwise the answer MUST be ignored (draft unchanged, nothing announced). A successful apply or reset MUST clear the draft and lead to the reads of FR-035; the
  row's saved value and source change only from those reads.
- **FR-024**: The shell MUST refuse, without a host request, any mutating or probing intent that the resolved
  capabilities or the row's permitted actions do not allow (dashboard and degraded hosts included), and show nothing
  for it. This includes a patch that sets or resets a `tools.<id>.customLocation` field when the capabilities lack
  `tools.edit-path`, which the apply entry point answers `capability-missing` (Background, 030 OQ-1), matching the
  offer rule of 030 FR-017.
- **FR-025**: The screen MUST NOT validate a path by its file name, access the file system, launch commands or make
  network requests; validity comes only from the host's test result.
- **FR-035**: The shell MUST read the tool inventory (030 "Read the inventory", needs `tools.observe`) and, when
  `settings.read` is granted, the preferences snapshot (030 "Read the snapshot"), each through its guarded entry point
  and accepted through the late-result helper: when External tools is entered by any route (including a deep link,
  Back and Forward), when the open project changes while it is shown, and after each successful apply or reset.
  Entering means arriving at External tools from a destination outside it; a route change between two External tools
  destinations (from one tool to another, or between a tool and none) is not an entry, reads nothing and only changes
  the expanded row (FR-041). A visit lasts from an entry until the shell arrives at a destination outside External
  tools. The rows' source, location, status and totals come only from the accepted inventory (or rescan); the saved
  value shown next to the draft comes only from the accepted snapshot's device-scope `tools.<id>.customLocation`.
  Without an accepted snapshot (not granted, not yet answered or failed), the saved value is shown as unknown. The view state is
  `loading` until the first inventory answer of the visit, `error` when it failed with no inventory shown, `empty` for
  an accepted inventory with scan state `never`, and `ready` otherwise. A later read that fails keeps the last
  accepted values on screen and shows the failure (FR-038). The screen offers no separate retry control in this
  mission; re-entering External tools reads again, and Rescan where it is offered.
- **FR-036**: Inventory reads and rescans are different 030 late-result subjects. Of the inventory answers the helper
  accepts, the shell MUST show the one whose request was issued last; an answer whose request was issued before the
  request of the inventory now shown MUST be ignored and not announced, though it ends its own pending state. When
  the open project changes, pending project-bound requests MUST stop showing as pending.
- **FR-037**: A test result MUST be applied to a row only when its candidate (mode and location) equals the row's
  current draft. This check is separate from, and in addition to, the late-result helper, which alone does not reject
  a result whose request is still the latest for its subject.
- **FR-038**: Each 030 failure code MUST be presented as follows, with its own text (the plan fixes the wording), in
  the place of the request that failed: for the inventory read, as the `error` view state when no inventory is shown
  and as a screen-level notice otherwise; for the snapshot read and a rescan, as a screen-level notice; for test,
  browse, apply and reset, on the row.

  | Code | Presentation |
  |---|---|
  | `capability-missing` | Nothing shown: the shell refused without a host request (FR-024), and the shell issues no read its capabilities do not grant. |
  | `not-permitted` | The host refused this request; distinct text from every other code. |
  | `not-available` | This host does not support the request. |
  | `host-failed` | The host could not complete the request. |
  | `malformed-answer` | The host's answer could not be used (this includes a location or device scope sent without `tools.edit-path`). |
  | `cancelled` | Browse only: nothing shown and nothing announced; focus returns to Browse. |
  | `invalid-value` (test) | The location is not an absolute location (the shell's decode refused the candidate, FR-020; no host request). |
  | `invalid-value` (apply) | The location is not accepted as an absolute location. |
  | other patch validation codes | The change was rejected as invalid. |
  | `stale` | Never shown. |

- **FR-039**: The shell MUST handle `studio-open-diagnostics` by navigating (a push) to the Diagnostics destination,
  with the tool id when the intent carries one, or without a tool when it carries none; when the Diagnostics section
  is not offered, or the detail does not decode (FR-020, which includes an unknown tool id), the intent MUST change
  nothing (no navigation, no route notification). In this mission the shell MUST map no behaviour to
  `studio-open-setup-guidance`: it makes no host request and no navigation.
- **FR-040**: Apply and Reset on every row share one 030 late-result subject (`studio-settings-patch` with scope
  `device`). While one device-scope patch is pending, the shell MUST NOT send another, and Apply and Reset on every
  row MUST NOT be submittable until it settles, so that no row is left waiting for an answer the helper would drop.
- **FR-041**: The tool named in an External tools route MUST only set which row is expanded on arrival; the shell
  passes it to the screen as a property, and the screen reports nothing back. On entry (FR-035), and on each route
  change within External tools, the route's tool row is expanded and no other row is; with no tool in the route, no
  row is expanded. While no inventory of the visit is accepted yet, this takes effect on the first accepted
  inventory; if the inventory shown has no row for that tool, no row is expanded. Later inventory answers (reads,
  rescans) do not change which row is expanded. The shell MUST NOT replace or push the route after applying the tool,
  and the user's later expanding and collapsing (FR-017) MUST leave the route as it is, so the route keeps naming the
  tool it arrived with.

**Fixtures, stories and tests**

- **FR-026**: The mission MUST provide a fixture host for Settings that answers capabilities, snapshot, inventory,
  test, browse, apply, reset and rescan from the 030 fixtures (each failure code of FR-038 included, and an inventory
  with fewer than four rows), with answers a test can hold, resolve, reject or deliver out of order. It is test and
  story support, not a contract addition.
- **FR-027**: Stories MUST cover: the top bar with the Settings action; the settings sidebar at 1280, 900 and 390 CSS
  pixels including the drawer; External tools in SET-03 (available) and SET-04 (needs attention), the latter with
  in-development sections enabled and in the live default (no Diagnostics link); one story per view state (`loading`,
  `error`, `empty`, `ready`); an inventory with fewer than four rows; collapsed, untested draft (Apply not
  submittable; seeded from data: a saved custom location and an accepted browse answer), testing, saved and read-only
  (dashboard, no paths) states; External tools at 390 CSS pixels with a long custom location, a long version string
  and a long project name; both themes. The tested state (Apply submittable) is element-internal (it follows only the
  screen's own Test of a typed draft), so it MUST be covered by the screen's interaction tests instead of a story.
  Data in stories MUST be synthetic.
- **FR-028**: Tests MUST assert keyboard focus, accessible names, and each bubbling, composed intent with its exact
  payload, and MUST include route round trips and a shell integration test with a synchronous route-changed callback.
- **FR-029**: Packages MUST stay free of I/O (`pnpm lint:no-io`), and element changes MUST pass `pnpm manifest:check`.

**Contract boundary**

- **FR-030**: The mission MUST consume the 030 vocabulary as delivered and MUST NOT add a contract field, capability
  name, intent, failure code or `ShellHost` member. If the work needs one, it MUST stop and return to triage (triage 029 re-triage
  trigger).

### Key Entities

- **Settings destination**: one settings section, optionally one tool on External tools or Diagnostics; part of the
  shell's existing destination type, with a canonical route. On External tools the tool only sets the row expanded on
  arrival (FR-041); the row expanded afterwards is screen state, not part of the destination.
- **Return point**: the destination and focus target remembered when Settings is entered from outside it; cleared
  on arriving outside Settings (FR-032).
- **Section offer**: which settings sections the resolved capabilities, the project state and the in-development
  switch make available; it determines the settings landing section (FR-002). Nothing is offered until the first
  capability resolution settles (FR-033).
- **Row editing state**: per tool, the mode (automatic or custom; its initial value from the snapshot, FR-018), the
  draft location, the pending action with its request identity and candidate, the last accepted test result and for
  which candidate it holds (which alone makes Apply submittable, FR-018), and the last failure to show on the row. It
  holds no saved value: that comes from the snapshot (FR-035). Created on the row's first expansion in a visit and
  kept, while the row is collapsed, until the visit ends. Transient: never persisted (#75).
- **External tools view**: the view state, the inventory now shown with the issue order of its request (FR-036), the
  accepted snapshot if any, and the read failure to show.
- **Tool inventory, observation, preferences snapshot, capabilities, intents, request envelope, result, failure
  codes**: as defined by 030 (spec, plan and contract as approved at `ec3df333`), used unchanged.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of settings destinations round-trip through format and parse, and a corpus of malformed settings
  routes (at least one each: unknown section, extra segment, trailing slash, bad percent-encoding, unknown tool id,
  project section without a project) each resolves to a valid destination with no thrown error.
- **SC-002**: Mission → Settings → section switch → close (by each of the two close controls, and by Back from the
  first settings destination) returns to the original destination and to the focus target remembered at entry
  (FR-005) in 100% of the integration cases
  (nested mission, project screen, picker, deep-link entry), with 0 duplicate route notifications including under a
  synchronous callback, and a startup deep link to Settings with deferred capabilities is kept or replaced exactly
  once.
- **SC-003**: Every pre-existing shell and element test passes unchanged, except the amendments named in the plan
  (FR-004), each of which is one of FR-004's three kinds: it extends a pinned set with this mission's settings
  members, adds the trailing optional project id to the pinned `setClient` signature, or allows the one named edge
  from the shell's view root to the settings session in a guard that keeps forbidding every other edge; 0 amendments
  of any other kind.
- **SC-004**: In the dashboard stories, 0 focusable elements on the External tools screen offer a mutating or probing
  action, and 0 host requests result from dispatching any mutating or probing intent.
- **SC-005**: In the stale-result scenarios (test A, change to B, resolve A late, with and without a test of B sent),
  B is never shown as tested or valid by A's answer and Apply is never submittable for B through A's answer; in the
  browse-cancel, browse-failure, apply-failure and re-read-failure scenarios the saved path is unchanged in 100% of
  runs; and in 100% of the Apply-gate cases (untested, test pending, test failed, test answered not `available`,
  draft edited after a successful test, empty draft) no device-scope patch can be sent for the draft.
- **SC-006**: In every inventory fixture, including after a partial rescan and with fewer than four rows, the rows
  shown are exactly the inventory's rows and the totals shown equal the counts of the rows shown.
- **SC-007**: At 1280, 900 and 390 CSS pixels in both themes the settings stories show exactly one sidebar region, no
  horizontal page scroll, and a current-section marker with an accessible name.
- **SC-008**: No contract file, capability name, intent, failure code or `ShellHost` member is added by this mission
  (diff check).
- **SC-009**: Each 030 failure code a host can answer (`not-permitted`, `not-available`, `host-failed`,
  `malformed-answer`, `cancelled`, patch validation codes) has a test per request kind it applies to that asserts the
  presentation of FR-038, including `invalid-value` (test) for a relative candidate, which sends no host request,
  and no test shows `stale` or `capability-missing`. A test asserts that a patch setting or
  resetting a `tools.<id>.customLocation` field, with `settings.write` granted but not `tools.edit-path`, sends no
  host request and shows nothing (FR-024).

## Assumptions

- Mission 030 lands before this mission's implementation starts, with the spec, plan and contract as approved at
  `ec3df333` (see Background), including the names `not-permitted` and `@moes-media/mission-shell/shell` and the
  operator's answer to 030's OQ-1. If the delivered 030 contract differs, this spec follows the delivered contract
  and the plan records the difference.
- The settings route prefix is `/settings`, with one segment per section and an optional tool segment under External
  tools; the exact grammar is a plan decision within FR-001 to FR-003.
- "Live build" means the shell mounted without the in-development switch; the fixture host and Storybook turn it on.
  No live host exists yet (016 and 017 are not built), so the switch is a shell option, not a build flag.
- The Diagnostics link on a missing service follows FR-011 and FR-016: it is rendered only where the Diagnostics
  section is offered, so not in a build that hides in-development sections (opening Diagnostics needs no capability
  per 030, but its screen is #81).
- The setup guidance link (`studio-open-setup-guidance`) is left out of this mission until a guidance target exists
  (#85 or #81), per the operator's answer to SPEC-1-08.
- The section-to-capability mapping defaults to: General and Appearance need `settings.read`; External tools needs
  `tools.observe`; Diagnostics needs `diagnostics.read`; Project settings needs `settings.read` and an open project;
  Dashboard layout needs `settings.read` and an open project. The plan confirms it. Because Diagnostics needs
  `diagnostics.read` while 030's `studio-open-diagnostics` needs no capability, a capability set without
  `diagnostics.read` renders no Diagnostics link and the intent changes nothing (FR-016, FR-039); the plan tests
  that case.
- Today's tiers are the `sk-mission-shell` expanded, collapsed and mobile tiers; the three acceptance widths map to
  them as they do today.
- Browser-mode interaction coverage depends on #69 (mission-shell's browser test project), which is still off; the
  plan must name where keyboard and focus tests run and report any check that cannot run.
- The repository's `storybook-build`, `visual` and `unit-tests` gates are dormant (`gates/dormant.json`) until the
  move to Ocelle (#9 to #14), and a dormant gate never counts as coverage. SC-004 and SC-007 are measured on stories,
  and constitution IV asks for visual regression against approved baselines for new screens. The plan MUST say where
  SC-004, SC-007 and the visual baselines are checked, and the implementation MUST report each one that cannot run as
  "not run" with the reason (constitution VIII), never as passed.
- The content of General, Appearance, Diagnostics, Project settings and Dashboard layout belongs to #86, #87, #81, #83
  and the dashboard layout work; host wiring to #79, #80 and #85; persistence to #75; discovery to #76. None is in
  scope.
- The open project's identity, which 030's request envelope binds and the snapshot's `project.projectId` must equal,
  reaches the shell as a new optional shell mount option and an optional argument of the client change, beside the
  client (plan, squad round 1); it is not a `ShellHost` member and not a contract addition (FR-030). A project is open
  when the shell has a client. Project-bound requests are bound to the given identity, or to none when the shell has
  no client or was given no identity. The shell knows whether a project is open whenever it has its client value (at
  mount and at each client change), so the project half of FR-033 resolves at once in this mission; only the
  capability wait can hold a settings route.
- The OQ-1 rule (FR-024, Background) is taken from 030's `approvals.md` at `0fc34d08`. SC-009's case "a patch with
  `settings.write` but not `tools.edit-path`" builds its capability set in the test through the fixture host's
  capability option, not from a 030 fixture (spec check 3, SPEC-3-02).
- Test connection in Automatic mode sends the automatic candidate; its result shows in the row's test area as the
  automatic resolution's status and never affects Apply, which exists only in Custom mode (SPEC-3-03).
- A browse answer is applied only to a row still in Custom mode whose draft was not edited since the browse was issued;
  otherwise it is ignored and not announced (FR-023, SPEC-3-04).
- Results that arrive after their External tools visit ended are accepted by the late-result helper (which settles
  them) but neither shown nor announced (FR-022). A device-scope patch still pending on re-entry keeps Apply and Reset
  not submittable until it settles, since the pending patch belongs to the shell, not to the visit (FR-040); re-entry
  reads the inventory and the snapshot again (FR-035) (SPEC-3-05).
