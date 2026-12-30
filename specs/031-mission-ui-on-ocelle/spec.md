# Feature Specification: mission-ui on Ocelle, the first buildable bundle

**Feature Branch**: `claude/031-ocelle-base`

**Created**: 2026-12-30

**Status**: Draft

**Input**: User description: "Mission per triage 031 (#10, #11, #12, #13): build the first mission-ui bundle that
resolves, by removing every @spec-kitty import under packages/mission-ui/src (the 17 side-effect imports of
@spec-kitty/elements and the 10 @spec-kitty/styles imports in library-sheets.ts and progress-sheet.ts) and rendering
each library element and class family with its vendored Ocelle counterpart at ca11119 (the nine swaps of #10; the
facts, empty-state, progress, data-table and event-timeline families of #11; the breadcrumbs, segmented-choice,
workflow-board and workflow-lane families of #12; ocelle-pill-tag including E-29, ocelle-status-indicator and
ocelle-metric of #13), recording every manifest difference; switch the 120 test imports of @spec-kitty/tokens and
apps/storybook preview.ts:5 to @ocelle/tokens and preview.ts:7 plus the two manifest test imports to
@ocelle/elements, with no --sk-* renames (#9); keep every public element and event name (no #6 rename); make
ocelle-* registration explicit for mission-shell; no stand-in or mock for @spec-kitty/*; no ci.yml or
gates/dormant.json change; #9, #14 and #50 stay out."

## Background

Issue #8 vendored the built Ocelle packages (`@ocelle/elements`, `@ocelle/styles`, `@ocelle/tokens`) under
`vendor/ocelle/` at upstream commit `ca11119` and removed `@spec-kitty/*` from every `package.json` and the
lockfile. The code was not moved: 19 files under `packages/mission-ui/src` still hold 27 import statements of
`@spec-kitty/*` (17 side-effect imports of `@spec-kitty/elements`, 9 `@spec-kitty/styles` imports in
`library-sheets.ts`, 1 in `progress-sheet.ts`). Those modules no longer exist, so nothing that registers mission-ui
elements can be built or run. That blocks the desktop window (016, draft PR #127), the dashboard bundle (017, PR
#128), the frame tests mission 029 left for #14's re-run list, Storybook, and the dormant gates `typecheck`,
`unit-tests`, `storybook-build` and `visual` (`gates/dormant.json`).

Triage 031 (`triage/031-mission-ui-on-ocelle.md`, approved by the operator) makes #10, #11, #12 and #13 one
architectural mission, because no subset of them removes every import: 10 of the 17 element imports serve tags from
both #10 and #13, and `library-sheets.ts` is one module whose nine lines belong to #11, #12 and #13. The triage
record holds the full per-file, per-line table; this spec does not repeat it but is bound by it.

Operator answers recorded in the triage: fold #11 and #12 in (Q1 = a); switch the token loading imports of tests and
Storybook to `@ocelle/tokens` here, without renaming any `--sk-*` custom property (Q2); keep every public element and
event name, no #6 rename (Q3); no change to `ci.yml` or `gates/dormant.json`, gate reactivation is a separate
governance change after landing (Q4).

Operator answers recorded at spec check 1 (`reviews/spec/check-1.md`):

- SPEC-1-02 = a: the exceptions and gaps whose sunset Ocelle at `ca11119` meets but that sit outside #10 to #13 stay
  unchanged in this mission, each with a follow-up issue: #195 (tabs, E-26), #196 (dialog, E-32), #197
  (listbox/option, E-33 and E-36), #198 (tooltip, G-12).
- SPEC-1-03 = a: the `::part()` paint and size exceptions on the swapped Spec Kitty elements (E-18, E-31, E-34 and the
  part overrides in `header-parts.ts` and `files-parts.ts`) are dropped and retired, and Ocelle's default look is
  accepted. The mapping record notes each dropped override and its visible effect.
- SPEC-1-04 = a: every mission-ui test passes at landing, except tests that read computed `--sk-*` token values and
  break only because `@ocelle/tokens` is loaded before #9. Each such test is listed with its reason and handed to #9;
  none is skipped or hidden, and no `--sk-*` custom property is re-defined. Every other failure blocks landing.

Operator decisions recorded at plan squad round 1 (`reviews/plan/round-1/refute.md`, all (a), 2026-12-30), which amend
this spec where noted:

- PLAN-A11Y-1-001 = a: the filter group, work package board and lanes take Ocelle's keyboard and ARIA model. FR-019,
  SC-006 and FR-015 allow a listed, reviewed change of exactly the assertions the plan lists (plan D13), each recorded
  with its old and new behaviour in the mapping record and pinned by a new failing-first test. Every other keyboard or
  accessibility assertion stays protected.
- PLAN-A11Y-1-005 = a: the context sidebar's own navigation landmark replaces the shell's inner section navigation;
  the shell landmark assertion joins the listed changes under FR-019.
- PLAN-A11Y-1-004 = a: Ocelle's breadcrumbs have no activatable or inert non-link crumb at `ca11119`; both breadcrumb
  trails keep their current markup under an operator-approved exception, recorded as a gap with design-library issue
  #201.
- PLAN-FRESH-1-002 = a: Ocelle's action row has no static mode at `ca11119`; rows that were not activatable are
  rendered in Studio's own non-interactive markup under an operator-approved exception, recorded as a gap with
  design-library issue #202.
- PLAN-SVELTE-1-002 = a: every announced notice keeps its politeness (the connection banner's reconnecting notice
  stays polite).
- PLAN-A11Y-1-007 = a: a contrast failure in either theme is a blocking token gap the operator handles per screen; it
  is never listed under SPEC-1-04.
- PLAN-VISUAL-1-001 = a and PLAN-VISUAL-1-002 = a: Storybook's canvas is painted from Ocelle tokens, and a theme
  switch lets every story be reviewed in both themes, with no new story.

Wording aligned after the task analysis (`analysis-report.md` L1, L2; operator decision relayed by the orchestrator,
2026-12-30), no requirement changed: FR-022 no longer qualifies E-01's retirement, which PLAN-A11Y-1-001 = a made full;
the Assumptions name the two constitution V exceptions (#201, #202). After the second task analysis (`analysis-report.md`
of commit `6f28f891`, I3; recorded here for L9 of the third), acceptance scenario 2 of User Story 6 lists the decision
set of data-model.md `Mapping record entry.Decision` (stopped at the Studio boundary and kept as a non-paint part rule
added), which the Edge Cases already described; no requirement changed.

Terms used below:

- **Library element**: a custom element or class family the design library provides. "Spec Kitty library" means the
  former `@spec-kitty/elements` and `@spec-kitty/styles`; "Ocelle" means the vendored `@ocelle/*` at `ca11119`.
- **Studio element**: one of mission-ui's own custom elements (`sk-*` today, renamed by #6 later). Its tag, public
  properties, slots, CSS parts it documents and events it dispatches are its **public surface**.
- **Swap**: rendering a library element or class family with its Ocelle counterpart instead.
- **Manifest difference**: a difference between the Spec Kitty library's documented API for a swapped element and
  its Ocelle counterpart's entry in `vendor/ocelle/elements/custom-elements.json` (exported as
  `@ocelle/elements/custom-elements.json`; attribute, property, value,
  slot, part, event or default), together with how Studio handles it.
- **Registration**: defining a custom element with the browser's registry so the tag is upgraded. An unregistered
  tag renders as an inert unknown element without any error.

## User Scenarios & Testing *(mandatory)*

The users of this mission are the Studio developers and agents who build, test and review mission-ui and
mission-shell, the hosts that embed them (016, 017), and, through those hosts, the people who use Studio's screens.

### User Story 1 - The mission-ui bundle builds and its tests run (Priority: P1)

A developer or CI job that builds or tests anything registering mission-ui elements (the hosts, Storybook,
mission-ui's own tests, mission-shell's browser tests that mount mission-ui elements) gets a successful module
resolution: no import anywhere in mission-ui's source, its tests or Storybook's preview names `@spec-kitty/*`.

**Why this priority**: It is the outcome that unblocks 016, 017, the 029 frame tests, Storybook and the dormant
gates. Without it nothing else in this mission can be shown to work.

**Independent Test**: With only the vendored `@ocelle/*` packages installed (no `@spec-kitty/*` package anywhere,
no stand-in), build a bundle that imports mission-ui's entry point, and run mission-ui's test suite; both resolve
every module.

**Acceptance Scenarios**:

1. **Given** the branch at landing, **When** every file under `packages/mission-ui/src`, `packages/mission-ui/test`,
   `packages/mission-shell/src` and `apps/storybook/.storybook` is searched for an import or `import()` of
   `@spec-kitty/`, **Then** none is found.
2. **Given** a clean install from the lockfile, **When** a bundle that imports mission-ui's entry point is built,
   **Then** it builds without an unresolved-module error.
3. **Given** a clean install, **When** mission-ui's test suite runs, **Then** every test file loads (no test file
   fails to import), and the run's result is recorded on a named commit.
4. **Given** the workspace, **When** it is searched for a package, path alias, resolver plugin or file that provides
   a module named `@spec-kitty/*`, **Then** none exists.

---

### User Story 2 - Every screen renders its primitives with Ocelle elements (Priority: P1)

A person using any Studio screen (missions, ops, pipeline, projects, drift, work package board and screen, artifact
viewer, open-project dialog, the shell frame and its tree and nav items, the phase bar, the mission sample) sees the
same content, states and actions as before, rendered with Ocelle's elements: buttons, notices, section and page
headers, action rows, cards, sidebars and rails, form inputs, pill tags, status indicators, metrics, facts, empty
states, progress, data tables, event timelines, breadcrumbs, segmented choices, workflow boards and lanes.

**Why this priority**: Constitution V requires library primitives to be rendered with the library's element. The
imports can only go once the elements they registered are no longer used.

**Independent Test**: For each Studio element, render it in each view state with its synthetic fixtures and check
that every library primitive it shows is an `ocelle-*` element that is registered, and that no Spec Kitty library
tag or class family remains.

**Acceptance Scenarios**:

1. **Given** any Studio element in any view state, **When** it renders, **Then** it contains no Spec Kitty library
   tag (`sk-button`, `sk-notice`, `sk-section-header`, `sk-action-row`, `sk-page-header`, `sk-card`,
   `sk-context-sidebar`, `sk-personal-rail`, `sk-form-input`, `sk-pill-tag`, `sk-status-indicator`, `sk-metric`) and
   no Spec Kitty library class family (`sk-facts*`, `sk-empty-state*`, `sk-progress*`, `sk-data-table*`,
   `sk-event-timeline*`, `sk-breadcrumbs*`, `sk-segmented-choice*`, `sk-workflow-board*`, `sk-workflow-lane*`,
   `sk-pill-tag*`). The `sk-pill-tag*` class family (E-29) is covered by the `ocelle-pill-tag` element entry, so the
   mapping record counts 12 elements and 9 class families. The one exception is the `sk-breadcrumbs*` family in the
   two breadcrumb trails kept under the gap of #201 (PLAN-A11Y-1-004 = a).
2. **Given** any Studio element in any view state, **When** it renders, **Then** every `ocelle-*` tag in its rendered
   tree (light and shadow) is registered.
3. **Given** the Work Package pill in the artifact inspector (today a raw `button.sk-pill-tag`, exception E-29),
   **When** it renders, **Then** it is an interactive Ocelle pill tag that keeps its activation, its accessible name,
   its one-line ellipsis and the full title available as before.
4. **Given** the screens that show data (facts, empty states, progress, tables, timelines) and workflow (board,
   lanes, breadcrumbs, segmented choices), **When** they render with the existing fixtures, **Then** they show the
   same rows, labels, counts, states and order as before the change: the existing per-view-state content
   assertions keep their expected values, and only the library tag or class selectors they use change.

---

### User Story 3 - Hosts and consumers see the same public surface (Priority: P1)

The shell's intent table, the hosts and any consumer of mission-ui keep working without change: every Studio
element keeps its tag, its public properties, its documented slots and parts, and every event it dispatches keeps
its name and payload, even where the underlying Ocelle element dispatches a different event.

**Why this priority**: Event names and payloads are a contract between the screens, the shell and every host
(constitution III), and the operator ruled out renames in this mission (Q3).

**Independent Test**: Compare mission-ui's custom-elements manifest before and after the mission for the public
surface, and run the interaction tests that assert every emitted event and its payload.

**Acceptance Scenarios**:

1. **Given** mission-ui's custom-elements manifest at the base commit and at landing, **When** the tags, public
   attributes and properties, documented slots and CSS parts, dispatched event names and, where the manifest records
   them, event payload types of the Studio elements are compared, **Then** none was removed, renamed or changed.
2. **Given** a user action that dispatched a Studio event before (for example an action row activation, a filter
   change, a pill activation, a refresh), **When** the same action is taken on the Ocelle-rendered element, **Then**
   the same Studio event is dispatched once, with the same name, payload, `bubbles` and `composed`.
3. **Given** `sk-filter-toggle-group`, **When** a segment is chosen, **Then** it still dispatches `sk-filter-change`
   with the same payload, while rendering an Ocelle segmented choice.

---

### User Story 4 - mission-shell owns the registration of what it renders (Priority: P2)

mission-shell's `ConnectionBanner` and `RefreshButton` render library primitives (today `<sk-notice>` and
`<sk-button>`) that only work because mission-ui registers the library as a side effect. After the mission they
render Ocelle elements whose registration is explicit and does not depend on another package's side effect.

**Why this priority**: Removing mission-ui's side-effect import would otherwise break these two components
silently. Who registers `ocelle-*` elements is a design decision 016, 017 and #14 build on.

**Independent Test**: Mount `ConnectionBanner` and `RefreshButton` in a test that loads mission-shell's code without
importing mission-ui, and check that the Ocelle elements they render are registered.

**Acceptance Scenarios**:

1. **Given** a test that mounts `ConnectionBanner` without loading mission-ui, **When** it shows a connection
   notice, **Then** the notice is a registered Ocelle notice and is announced to assistive technology as before, with
   the same politeness.
2. **Given** a test that mounts `RefreshButton` without loading mission-ui, **When** it renders, **Then** it is a
   registered Ocelle button with an accessible name, operable by keyboard, and activating it emits the same refresh
   intent as before.
3. **Given** the plan's decision on who registers `ocelle-*` elements, **When** the code is read, **Then** each
   package that renders an `ocelle-*` tag registers it through that one documented mechanism, and no package relies
   on another package's import for a tag it renders.

---

### User Story 5 - Keyboard and accessibility behaviour do not regress (Priority: P2)

A keyboard or assistive-technology user can do everything they could before: reach and operate every interactive
element, see a focus indicator, hear accessible names and announcements, and use the work package board and the
filter group with the same keys.

**Why this priority**: Constitution IV. #12 calls out the board and filter keyboard behaviour as a risk, and every
swapped primitive changes the element that receives focus.

**Independent Test**: Run the existing accessibility and keyboard tests unchanged in what they assert (no assertion
weakened or re-baselined), except the listed, reviewed changes of FR-019, plus new tests for every icon-only or
compact button's accessible name, for visible focus, and for the new behaviour of each listed change.

**Acceptance Scenarios**:

1. **Given** the existing keyboard tests for the work package board and the filter group, **When** they run against
   the Ocelle-rendered elements, **Then** they pass without any assertion being removed or loosened, except the
   assertions listed under FR-019, whose new expected behaviour (one roving tab stop with arrows and Home/End in a
   named toolbar; lanes as groups named by label and count; the board region named by its label) is recorded in the
   mapping record and pinned by tests that failed first.
2. **Given** any button that showed only an icon or a compact label before, **When** it is rendered with Ocelle,
   **Then** it has an accessible name.
3. **Given** a notice that was announced before, **When** it is rendered with Ocelle, **Then** it is announced
   (Ocelle's announce behaviour or an equivalent live region).
4. **Given** any interactive Ocelle element in a Studio screen, **When** it receives keyboard focus, **Then** a
   visible focus indicator is shown.

---

### User Story 6 - Reviewers can see every API difference and decision (Priority: P3)

A reviewer, the operator, or the later #9, #14 and #6 work can read, per swapped element and class family, how the
Spec Kitty API maps to the Ocelle API at `ca11119`, every difference found, and the decision taken for it, including
each role #11 marks "not this mission".

**Why this priority**: The swaps carry design questions (for example `ghost` → `quiet`, `size="icon"` → compact with
a label, tone `attention` → `warning`, the action-row activation event). Recording them keeps the review honest and
lets #108 (re-vendoring) see what would move.

**Independent Test**: Open the mapping record and check that every swapped element and class family in scope has an
entry, each entry cites the Ocelle manifest at `ca11119`, and every difference has a decision.

**Acceptance Scenarios**:

1. **Given** the mapping record in the feature directory, **When** it is checked against the 12 elements and 9 class
   families in scope, **Then** each has an entry naming its Ocelle counterpart.
2. **Given** an entry, **When** its differences are read, **Then** each states the Spec Kitty value, the Ocelle value
   at `ca11119`, and the decision (mapped, re-dispatched, stopped at the Studio boundary, kept as a non-paint part
   rule with reason, dropped with reason, or recorded as a gap with an issue reference).
3. **Given** a role the Ocelle library does not provide at `ca11119`, **When** the record is read, **Then** the role
   has a decision, and if a local stand-in is used it is backed by an operator-approved exception with scope and a
   sunset (constitution V).

---

### Edge Cases

- **A tag is rendered but not registered.** The browser shows an inert unknown element and no error. Tests must
  assert that every rendered `ocelle-*` tag is defined (User Story 2, scenario 2); a passing render alone is not
  evidence.
- **A `--sk-*` custom property that Ocelle tokens do not define.** With tests and Storybook loading `@ocelle/tokens`
  (Q2) while project CSS still uses `--sk-*` (#9), a `--sk-*` that neither Ocelle nor project CSS defines resolves to
  its fallback or to nothing. The mission lists every affected `--sk-*` use and every test that reads a computed
  token value. A test that reads a computed `--sk-*` token value and fails only because `@ocelle/tokens` is loaded
  before #9 is listed with its reason and handed to #9; it is not skipped, hidden or weakened (SPEC-1-04). Any other
  failing test blocks landing. No `--sk-*` is re-defined to make a test pass, and no `--sk-*` is renamed (that is
  #9).
- **An Ocelle element dispatches a different event than the Spec Kitty element did.** The Studio element listens to
  Ocelle's event and re-dispatches its own public event once; it never dispatches twice and never leaks a duplicate
  under both names to consumers that listened to the old library event. An Ocelle event Studio does not declare does
  not leave a Studio element or the shell.
- **An Ocelle element has no value for a variant Studio used** (for example a size or tone). The mapping record states
  the nearest value and why, or records a gap; the screen does not fall back to hand-written CSS that re-implements
  the primitive (constitution V).
- **A test asserts a Spec Kitty library internal** (a `::part()` name, a class, a shadow structure). The two
  manifest-driven part tests move to the Ocelle manifest; any other such test is rewritten against Ocelle's
  documented surface, never against Ocelle's undocumented internals. Where that test is a keyboard or accessibility
  test, the rewrite keeps the asserted behaviour (focus target, accessible name, role, announcement) through Ocelle's
  documented surface (the focused host, the accessibility tree's role and name, the presence of a focus ring), as the
  mapping record's rewrite table states per test (FR-019). A keyboard or accessibility test is never listed under
  SPEC-1-04.
- **A `::part()` override targets a swapped Spec Kitty element.** After the swap it matches nothing. A paint or size
  override is dropped and its exception retired, not carried onto an Ocelle part (SPEC-1-03); the mapping record notes
  the visible effect. A rule that only hides content visually while keeping it named for assistive technology (the
  missions search label) is not paint; it is kept on the documented Ocelle part and recorded, so the screen's content
  does not change (SC-008).
- **Both themes.** Loading `@ocelle/tokens` while project CSS uses `--sk-*` can break one theme only. Each theme is
  checked by a contrast test that can fail (a failure is a blocking token gap, PLAN-A11Y-1-007 = a), and in stories,
  through Storybook's theme switch, by the visual review lens, because the `visual` gate is dormant until #17.
- **Narrow width.** The swapped sidebar, rail and page header can lay out differently at narrow width (the 390px
  layouts of E-16 and E-19). Narrow width is checked by overflow tests and in stories through the visual review lens,
  for the same reason.
- **Stylelint allows only `--sk-*` values.** Project CSS added by this mission uses existing tokens and only layout
  properties, and does not style Ocelle internals; anything that would need `--ocelle-*` values waits for #9.
- **Storybook preview loads tokens and elements globally.** Once preview stops loading `@spec-kitty/elements`, stories
  must still render every Ocelle element they show, through the same registration mechanism as the product (User
  Story 4), not through a preview-only import that hides a missing registration. The preview's canvas is painted from
  Ocelle tokens, not from `--sk-*` (FR-020 holds: no `--sk-*` is defined or renamed).
- **Re-vendoring (#108) lands during this mission.** The mapping record and tests are pinned to `ca11119`; a
  re-vendor is a separate change that re-checks the record.

## Requirements *(mandatory)*

### Functional Requirements

**Imports and resolution**

- **FR-001**: A file under `packages/mission-ui/src` MUST NOT import (statically or dynamically) any `@spec-kitty/*`
  module. This removes the 17 side-effect imports of `@spec-kitty/elements` and the 10 `@spec-kitty/styles` imports
  listed in the triage record.
- **FR-002**: A file under `packages/mission-ui/test` MUST NOT import any `@spec-kitty/*` module. The 120 imports of
  `@spec-kitty/tokens` (119 test files and `test/support/missions-screen-harness.ts`) load `@ocelle/tokens` instead;
  the two imports of `@spec-kitty/elements/custom-elements.json` (`test/drift-part-selectors.test.ts`,
  `test/wp-part-selectors.test.ts`) read the Ocelle elements manifest instead.
- **FR-003**: `apps/storybook/.storybook/preview.ts` MUST load `@ocelle/tokens` instead of `@spec-kitty/tokens` and
  MUST NOT import `@spec-kitty/elements`.
- **FR-004**: The workspace MUST NOT contain any package, path alias, resolver configuration, mock or file that
  provides a module named `@spec-kitty/*`. The mission MUST NOT add a local stand-in element, raw control or
  hand-built chrome for a primitive Ocelle provides at `ca11119`. The existing local stand-ins outside #10 to #13
  (`sk-shell-nav-item` for #14; the tablist of E-26, the dialog chrome of E-32, the listbox and options of E-33 and
  E-36, the compact-mode label bubble of G-12) stay as they are, each with its follow-up issue (FR-022, FR-025). Two
  roles Ocelle lacks at `ca11119` keep Studio markup under operator-approved exceptions with design-library issues:
  breadcrumb trails with in-app (intent) crumbs (#201) and action rows that are not activatable (#202).
- **FR-005**: A bundle that imports mission-ui's entry point MUST build from a clean install of the lockfile, and
  mission-ui's test suite MUST load every test file and every test MUST pass, except a test that reads a computed
  `--sk-*` token value and fails only because `@ocelle/tokens` is loaded before #9; each such test is listed with its
  reason and handed to #9, and none is skipped or hidden (SPEC-1-04). Any other failing test blocks landing. The
  build and test results are recorded on a named commit (constitution VIII).

**Swaps**

- **FR-006**: Every Studio element and story MUST render the nine library elements of #10 (`sk-button`, `sk-notice`,
  `sk-section-header`, `sk-action-row`, `sk-page-header`, `sk-card`, `sk-context-sidebar`, `sk-personal-rail`,
  `sk-form-input`) with their Ocelle counterparts.
- **FR-007**: Every Studio element and story MUST render the three former gaps of #13 with `ocelle-pill-tag`,
  `ocelle-status-indicator` and `ocelle-metric`. The raw `button.sk-pill-tag` in the artifact inspector (E-29) MUST
  become an interactive `ocelle-pill-tag`, keeping its activation, accessible name, one-line ellipsis and full-title
  disclosure.
- **FR-008**: Every Studio element and story MUST render the five data-display families of #11 (facts, empty state,
  progress, data table, event timeline) with `ocelle-facts`/`ocelle-fact`, `ocelle-empty-state`, `ocelle-progress`,
  `ocelle-data-table` and `ocelle-event-timeline`/`ocelle-timeline-event`. `progress-sheet.ts` stops importing a
  Spec Kitty sheet (it is removed or no longer needed); the shell frame keeps showing progress.
- **FR-009**: Every Studio element and story MUST render the four navigation and workflow families of #12
  (breadcrumbs, segmented choice, workflow board, workflow lane) with `ocelle-breadcrumbs`,
  `ocelle-segmented-choice`/`ocelle-segment`, `ocelle-workflow-board` and `ocelle-workflow-lane`.
  `sk-filter-toggle-group` stays a Studio element that renders an Ocelle segmented choice and keeps its public
  surface, including `sk-filter-change`. Exception (PLAN-A11Y-1-004 = a): a breadcrumb trail whose crumbs raise Studio
  intents instead of navigating (today both trails, in the work package and pipeline screens) keeps its current
  markup, recorded in the mapping record as a gap with issue #201; its keyboard and activation assertions stay.
- **FR-010**: mission-shell's `ConnectionBanner.svelte` and `RefreshButton.svelte` MUST render Ocelle elements
  instead of `<sk-notice>` and `<sk-button>`.
- **FR-011**: After the swaps, `library-sheets.ts` MUST NOT import any Spec Kitty sheet; it is removed if no sheet is
  left in it.
- **FR-012**: Project CSS changed by this mission MUST be limited to layout and existing design tokens (constitution
  V), MUST NOT re-implement a primitive Ocelle provides, and MUST NOT target Ocelle elements' internal structure
  beyond the parts and custom properties their manifest documents. No paint or size override of a swapped Spec Kitty
  element is carried onto an Ocelle element's parts; Ocelle's default look is accepted (SPEC-1-03).

**Registration**

- **FR-013**: Every `ocelle-*` tag a Studio element, story or mission-shell component renders MUST be registered
  through one documented mechanism decided in the plan, and each package MUST register (directly or through that
  mechanism) every `ocelle-*` tag it renders, without depending on another package's side-effect import.
- **FR-014**: Tests MUST assert, for each Studio element in each view state and for `ConnectionBanner` and
  `RefreshButton`, that every rendered `ocelle-*` tag is registered.

**Public surface**

- **FR-015**: Every Studio element MUST keep its tag, public attributes and properties, documented slots and parts,
  and every event name and payload it dispatches (no #6 rename, Q3). Where an Ocelle element's event differs from the
  Spec Kitty element's, the Studio element MUST re-dispatch its existing public event exactly once per user action,
  with the same payload, `bubbles` and `composed`. One behaviour change is allowed and recorded in the mapping record
  (PLAN-A11Y-1-001 = a): `sk-filter-toggle-group`'s `value` set to an id that matches no option keeps the current press
  instead of pressing none, because Ocelle's segmented choice always has exactly one segment pressed; the property's
  name and type do not change.
- **FR-016**: mission-ui's custom-elements manifest MUST be regenerated, and any typings generated from it for
  mission-shell updated; the regenerated manifest MUST show no removed, renamed or changed public tag, attribute,
  property, documented slot, CSS part, event name or recorded event payload type compared with the base commit.

**Accessibility**

- **FR-017**: Every interactive element MUST remain reachable and operable by keyboard with a visible focus indicator
  and an accessible name. Every icon-only or compact button MUST have an accessible name.
- **FR-018**: Notices that were announced to assistive technology before MUST still be announced, with the same
  politeness (PLAN-SVELTE-1-002 = a).
- **FR-019**: The keyboard behaviour of the work package board and the filter group MUST NOT regress. Existing
  keyboard and accessibility tests MUST keep every assertion; none is removed, loosened or re-baselined to pass.
  Amended by the operator at plan squad round 1 (PLAN-A11Y-1-001 = a, PLAN-A11Y-1-005 = a): exactly the assertions
  listed in plan D13 (the filter group's tab-stop model, container role, none-pressed state and focus-ring element;
  the board lanes' heading-labelled sections and count; the board scroller's region, tab stop and naming; the shell's
  complementary-landmark count) change to Ocelle's keyboard and ARIA model. Each is a reviewed change, recorded in
  the mapping record with its old and new behaviour and accessibility effect, and its new behaviour is pinned by a
  test committed failing first. No other keyboard or accessibility assertion may change.

**Tokens**

- **FR-020**: This mission MUST NOT rename, add or re-define any `--sk-*` custom property (#9 owns that). The
  mission MUST record, in the feature directory, each `--sk-*` use whose value no longer resolves once tests and
  Storybook load `@ocelle/tokens`, and each test that reads a computed token value, with how each is handled.

**Records and documentation**

- **FR-021**: The feature directory MUST hold a mapping record with an entry for each of the 12 elements and 9 class
  families in scope: its Ocelle counterpart at `ca11119`, every manifest difference (Spec Kitty value, Ocelle value,
  decision), a decision for each role #11 or #12 marks "not this mission" or that Ocelle lacks, and each dropped
  `::part()` override of that element (FR-022) with its visible effect.
- **FR-022**: Exceptions and gaps whose sunset this mission's swaps meet MUST be retired or re-worded where they are
  recorded (`eslint.config.mjs`, `stylelint.config.mjs` and the records they cite). These include E-29 (the raw pill
  button); E-01 (the filter group's toggle group); E-02 (workflow
  board, lane, progress); E-03 (breadcrumbs, empty state, progress) and the Ops loading and empty gap that follows
  E-03; E-17 (a library element per adopted family); E-27 (facts, empty-state and progress families); and the
  `::part()` paint and size exceptions on the swapped elements, which are dropped (SPEC-1-03): E-18, E-31, E-34 and
  the part overrides in `header-parts.ts` and `files-parts.ts`. The plan enumerates the full list from the two lint
  configurations; any exception still needed states why. E-01 and the filter group's joined-row rounding E-14 are
  retired in full (PLAN-A11Y-1-001 = a). The breadcrumb parts of E-03 and E-17 stay, re-worded with sunset #201
  (PLAN-A11Y-1-004 = a). Exceptions and gaps outside #10 to #13 whose sunset Ocelle at
  `ca11119` meets stay unchanged in this mission (SPEC-1-02): E-26 (#195), E-32 (#196), E-33 and E-36 (#197), G-12
  (#198).
- **FR-023**: The READMEs of mission-ui and mission-shell MUST describe the new loading of tokens and elements and
  the registration mechanism; the comment in `progress-sheet.ts` that names `@spec-kitty` goes with the file or is
  re-worded.

**Boundaries**

- **FR-024**: The mission MUST NOT change `.github/workflows/ci.yml` or `gates/dormant.json` (Q4), the hygiene and
  locked-fetch rules that refuse `@spec-kitty/*`, anything under `contracts/` or `crates/`, or the vendored
  `vendor/ocelle/` files.
- **FR-025**: The mission MUST NOT perform the #9 mapping and renames, the monospace drop or the stylelint change; the
  #14 frame rebuild onto `ocelle-app-shell`, `ocelle-top-bar`, `ocelle-nav-item` and `ocelle-drawer`; host token
  loading (#15); visual baselines (#17); the move to npm packages (#50); or #12's optional extras
  (`ocelle-workflow-canvas`, `ocelle-scroller`, `ocelle-tabs`, `ocelle-code-block`, `ocelle-copy-field`); or the
  follow-ups #195 (tabs), #196 (dialog), #197 (listbox and option) and #198 (tooltip).
- **FR-026**: Behaviour changes MUST start with a failing test committed on its own, then the implementation
  (constitution VIII), phase by phase.

### Key Entities

- **Studio element**: one of mission-ui's custom elements; its public surface (tag, attributes, properties, slots,
  parts, events) is a contract with the shell and hosts and does not change here.
- **Library primitive**: an element or class family the design library provides; each in scope has one Ocelle
  counterpart at `ca11119`.
- **Mapping record entry**: one per swapped primitive; Spec Kitty API, Ocelle API, differences and decisions.
- **Registration mechanism**: the one documented way each package defines the `ocelle-*` tags it renders.
- **Token gap entry**: one `--sk-*` use or computed-value test affected by loading `@ocelle/tokens`, with its
  handling.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 0 of the 27 `@spec-kitty` import statements remain under `packages/mission-ui/src`, and 0 `@spec-kitty`
  imports remain in mission-ui's tests (122 today: 120 token imports, 2 manifest imports) and Storybook's preview (2
  today). mission-shell's source has none today and gains none.
- **SC-002**: A bundle registering mission-ui elements builds from a clean install, 100% of mission-ui's test files
  load, and every test passes except tests that read a computed `--sk-*` token value and fail only because
  `@ocelle/tokens` is loaded before #9; each of those is listed with its reason and handed to #9 (none hidden or
  skipped). The pass and fail counts are recorded on a named commit; any other failure blocks landing.
- **SC-003**: 100% of the 12 elements and 9 class families in scope have a mapping record entry, and 100% of their
  recorded differences have a decision.
- **SC-004**: 0 public tags, attributes, properties, documented slots, CSS parts, event names or recorded event
  payload types of Studio elements are removed, renamed or changed between the base commit's manifest and the landing
  manifest.
- **SC-005**: 100% of the `ocelle-*` tags rendered by Studio elements in their view states, and by `ConnectionBanner`
  and `RefreshButton`, are asserted registered by a test.
- **SC-006**: 0 existing keyboard or accessibility assertions are removed or loosened, other than the changes listed
  under FR-019, each of which is recorded with its old and new behaviour and pinned by a test that failed first; every
  icon-only or compact button has an accessible name.
- **SC-007**: 0 packages, aliases, mocks or stand-ins for `@spec-kitty/*` exist in the workspace, 0 new local
  stand-ins for a primitive Ocelle provides at `ca11119` are added, and 0 `--sk-*` custom properties are renamed or
  re-defined.
- **SC-008**: Every Studio screen shows the same content, states and actions with the existing fixtures as before:
  100% of the existing per-view-state content assertions keep their expected values (only library tag or class
  selectors change). Stories show each view state for review; they are not the evidence.

## Assumptions

- The vendored Ocelle packages at `ca11119` are the reference for every API comparison; upstream
  `Ocelle-HQ/ocelle-components` was not reachable from the triage session, and the vendored build is upstream's own
  build output pinned by hash.
- All Ocelle counterparts named in scope exist in the vendored build at `ca11119` (checked in triage). Two roles they
  do not cover at `ca11119` keep Studio markup under operator-approved constitution V exceptions decided at plan squad
  round 1: event breadcrumbs (#201, PLAN-A11Y-1-004 = a) and static action rows (#202, PLAN-FRESH-1-002 = a). Any
  other role Ocelle lacks gets a recorded decision.
- The dormant gates stay dormant during and at the end of this mission; red/green evidence comes from the flow's
  recorded test runs on named commits, not from CI gate jobs. Reactivating gates is the separate Q4 change.
- The look of every screen changes, including where the dropped `::part()` overrides gave the prototype's paint and
  size (SPEC-1-03, accepted by the operator); with the `visual` gate dormant until #17, review relies on stories and
  the visual review lens. No baseline is updated by this mission.
- Expectations for the plan (plan decisions, not requirements): all implementation phases route to the default
  implementer, because the Lit and Svelte specialists have not landed; the work is cut into phases by import group
  (element swaps, data display, navigation and workflow, token loading, registration) so each phase shows its own
  red and green.
- #9, #14 and #50 follow separately; the imports written here use package names that survive the move to npm (#50).
