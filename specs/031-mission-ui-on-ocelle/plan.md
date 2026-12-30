# Implementation Plan: mission-ui on Ocelle, the first buildable bundle

**Branch**: `claude/031-ocelle-base` | **Date**: 2026-12-30 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/031-mission-ui-on-ocelle/spec.md` (approved 2026-12-30, `approvals.md`;
amended at plan squad round 1 for forks PLAN-A11Y-1-001, -004, -005 and PLAN-SVELTE-1-002, see spec § Background)

## Summary

Remove every `@spec-kitty/*` import from mission-ui's source (27), its tests (122) and Storybook's preview (2), and
render each library primitive with its vendored Ocelle element at `ca11119`. Each module that renders an `ocelle-*`
tag registers it by importing that tag's per-element entry (D2), mission-shell included. Tests and Storybook load
`@ocelle/tokens/tokens.css` (D3). No `--sk-*` changes (D4). Studio's public surface stays as it is (D6), and every API
difference is recorded in `contracts/ocelle-mapping.md` (FR-021). Two roles Ocelle lacks at `ca11119` stay in Studio
markup as recorded gaps: event breadcrumbs (#201) and static action rows (#202).

Research found facts that shape how this mission can be proven; the operator decided the three forks on 2026-12-30
(relayed by the orchestrator, recorded in § Complexity Tracking and § Forks): F1 (a), F2 (a), F3 (a). Plan squad
round 1 added eleven more decisions, all (a) (§ Squad round 1 decisions).

- **No flow suite runs mission-ui's tests** (research § R4). `tdd-check.sh` would select mission-ui's paths and run
  none of its tests, so no phase of this mission can produce red/green evidence as the flow requires. **Fork F1**; the
  interface 031 needs from the prerequisite is pinned in § Phases step 0.
- **The suite cannot pass until every `@spec-kitty` import is gone** (R4): on `main`, 121 of 183 `unit` files and 6
  of 9 `perf` files fail to load because they reach `src/index.ts` or an element module, while 62 `unit` files (919
  tests) and 3 `perf` files load and pass; the suite exits 2. So the phase shape cannot follow import groups one phase
  each and stay green. **Fork F2.**
- **734 `var(--sk-…)` uses of 55 names resolve to nothing** once the code loads with Ocelle tokens (R3). The spec
  already rules (Q2, SPEC-1-04); **Fork F3** asks the operator to confirm the sequencing knowing the scale.

The plan below is written with those decisions.

## Technical Context

**Language/Version**: TypeScript 5.9 (Lit 3.3.3 web components in `packages/mission-ui`; Svelte 5 in
`packages/mission-shell`). Node 22 for tooling (engines pin 22.22.2).

**Primary Dependencies**: the vendored `@ocelle/elements`, `@ocelle/tokens` (and `@ocelle/styles`, untouched) at
`ca11119`, linked as pnpm workspace packages. mission-shell gains `@ocelle/elements: workspace:*` (a workspace link;
`pnpm-lock.yaml` gains the importer entry, no new external package). No other dependency change.

**Storage**: N/A.

**Testing**: vitest 4.1 browser mode (Playwright provider, Chromium) for mission-ui (`unit`, `perf` projects) and
mission-shell's `unit` project; mission-shell's Node `logic` project and svelte-check; `tsc --noEmit` for mission-ui;
eslint, stylelint, `pnpm manifest:check` and `pnpm test:no-io` (active gates). The flow's runner for the browser
projects is Fork F1 (step 0).

**Target Platform**: Chromium (the hosts' webviews and Storybook). The two themes of `@ocelle/tokens`
(`data-theme="light|dark"`, `prefers-color-scheme`).

**Project Type**: web component library (mission-ui) and a Svelte shell (mission-shell) consumed by two hosts.

**Performance Goals**: no new ceiling. mission-ui's existing `*.perf.test.ts` ceilings stay unchanged and must pass.

**Constraints**:
- FR-004: no package, alias, resolver, mock or file providing `@spec-kitty/*`; no new local stand-in for a primitive
  Ocelle provides. The two gaps (#201, #202) are roles Ocelle lacks, kept under operator-approved exceptions.
- FR-012 and stylelint: project CSS stays layout-only with `var(--sk-…)` values (the validator accepts nothing else
  until #9); no styling of Ocelle internals; no paint or size override carried onto Ocelle parts. The one non-paint
  part rule kept is the visually hidden search label (D8).
- FR-015: public tags, attributes, properties, slots, parts and events unchanged; the one recorded behaviour change is
  `sk-filter-toggle-group`'s `value` (D7, fork PLAN-A11Y-1-001 a).
- Tooling: the one change is the transition-flag line of lane 032's tooling, `export const BROWSER_SELECTS_SOURCE =
  false;` in `tooling/speckit/bin/story-suites.mjs`, flipped to `true` in phase 1 (operator decision, § Phases step 0
  and phase 1; 032's approved plan D3); no other tooling file changes.
- FR-024: no change to `.github/workflows/ci.yml`, `gates/dormant.json`, `contracts/`, `crates/`, `vendor/ocelle/`, or
  the hygiene and locked-fetch rules.

**Scale/Scope**: 19 source files with imports, 14 element directories with swaps (about 60 source files touched),
2 Svelte components, 122 test-file import lines. Counted at plan round 1: 86 mission-ui test files name a retired
library tag or class family, 84 of their lines are absence assertions on one (re-pointed under the retired-selector
guard, D2), and 3 mission-shell test files (`banners`, `props`, `refresh`) query a library tag. 2 lint
configurations, the lint-rule messages, the R4 allowlist and its self-test, 2 READMEs, the mission-ui manifest and the
shell typings. Four phases (§ Phases).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I Screens perform no I/O | Rendering changes only; registration imports are module imports, not I/O. No fetch, timer or storage is added. Breadcrumb crumbs keep raising Studio intents, never navigating (D7, #201). | Pass |
| II Host and app boundaries | No host, adapter or core change. mission-shell gains a direct dependency on `@ocelle/elements` for what it renders (D2; in phase 2's G8, with the two Svelte swaps); the dependency direction (shell → library) is new and explicit instead of implicit through mission-ui. The shell layering lint bars `@ocelle/elements` from `core/`, `controller/` and `intents/` (D2). Declared as the architectural change of this mission. | Pass (architectural, declared) |
| III Contracts | No change under `contracts/` or to any Rust struct. Studio event names and payloads are kept (D6); FR-016's manifest comparison pins them. No undeclared `ocelle-*` event leaves a Studio element or the shell (D6). The prior feature's connection-presentation table line stays byte-identical (D5). | Pass |
| IV Accessibility, keyboard, visual | Keyboard and a11y assertions are kept (FR-019), except the listed, reviewed changes of fork PLAN-A11Y-1-001 (a) and PLAN-A11Y-1-005 (a), each recorded with old and new behaviour and pinned by new red tests (D13). Icon-only buttons are inventoried and named, focus is visible (D9); announcements keep their politeness (D5). Keyboard and a11y tests are never listable (D4). Both themes get a contrast test whose failure blocks (D9). Visual baselines are not updated (the `visual` gate is dormant until #17). | Pass with the operator's fork decisions |
| V Ocelle design-system conventions | Every primitive in scope is rendered with its Ocelle element; no new stand-in for a primitive Ocelle provides; exceptions whose sunset is met are retired (FR-022, research § R7). Two roles Ocelle lacks keep Studio markup under operator-approved exceptions with design-library issues (#201, #202). Existing stand-ins outside #10-#13 stay with their follow-ups (#195-#198, #14). | Pass |
| VI Naming | Public `sk-*` element and event names stay (Q3; VI allows the migration to defer them). No Studio element takes the `ocelle-` prefix. | Pass |
| VII Hygiene | No absolute paths, usernames or real data in fixtures, records or evidence; evidence is redacted before commit. Ocelle files stay byte-identical (vendor-integrity rule). | Pass |
| VIII Test-first | Every behaviour change starts with a red commit (§ Evidence), with a per-group evidence file so a red cannot be satisfied by the load baseline alone. Phase 1 makes the suite loadable and is the one runner-setup exemption, judged by the reviewer. The Storybook preview's new `theme` global (dark default) and canvas paint in phase 1 have no red test: an operator-approved exception (analysis C1 = a), judged with the `visual` lens; the exception lasts until #17's visual harness pins the preview (its sunset, analysis U4; § Evidence phase 1, Complexity Tracking). Runnability depends on the step-0 interface (F1 a; O-1 decided (a): a suite runs the gate self-tests), and on #203 landing before phase 1 (O-2 decided (a)). | Pass with F1 (a) and the C1 (a) exception; see Complexity Tracking and § Open questions |
| IX Independent review | Standard review per phase; the G2 and G6 commits that edit the R4 allowlist get a security-lens review (fork PLAN-FRONTEND-1-001 a); the operator decides every acceptance. | Pass |
| X Commits | DCO, conventional commits, merge not rebase. | Pass |

Post-design re-check (plan squad round 1): IV, V, VIII and IX re-stated for the round's decisions; no principle fails.
Fix pass 2: VIII re-stated for O-1 (a), the #203 dependency and O-2.
Fix pass 3: VIII re-stated for O-2 (a), #203 before phase 1.
Analysis fixes (2026-12-30): VIII re-stated for C1 (a), the operator-approved exception for the phase-1 Storybook
preview changes. Second analysis fixes (2026-12-30): VIII states that exception's end condition (U4: until #17's
visual harness pins the preview).
Third analysis fixes (2026-12-30): no Constitution Check change (I5 applies the existing #201 exception to the
runtime helper; U5 keeps each group's checks red at its red and green at its green).
Fourth analysis fixes (2026-12-30): no Constitution Check change (I7 = a makes the VIII red evidence recordable for
changed tests already failing at phase 1's head, still never satisfied by baseline failures alone).
Execution architecture receipt 1 and fifth analysis fixes (2026-12-30): II notes that the mission-shell dependency
lands in G8 (ARCH-003 a); no principle changes status. VIII is strengthened, not re-stated: a red is compared with its
parent commit (I8, ARCH-005), and phase 3's red fails on the new layering cases while its guards are declared
regression checks.
Sixth analysis fixes (2026-12-30): no principle changes status. VIII is restored for the shell's self-registration
(C2 = a): the shell static guard and the standalone registration test move into G8's red, so they fail before G8's
green adds the per-element imports; phase 3's red keeps the retired-selector guard (a regression check) and the
failing layering cases. No VIII exception is added.

## Design decisions

See `research.md` for the evidence and rejected alternatives.

- **D1 Scope source of truth.** The triage record's per-line table and `contracts/ocelle-mapping.md` are the work
  list. A swap not in the mapping record is not done; a difference found during implementation is added to the record
  in the same commit as the code that handles it.
- **D2 Registration: co-located per-element imports** (FR-013, `contracts/registration.md`). A module that renders
  `<ocelle-x>` in a template has `import '@ocelle/elements/ocelle-x.js';` among its imports, mission-shell's Svelte
  components included. `src/index.ts` keeps registering only Studio elements. What each guard proves:
  - **Static guard, FR-013** (the only per-module proof): `packages/mission-ui/test/ocelle-registration.test.ts` reads
    every source file (stories and `story-support/` included) through
    `import.meta.glob('../src/**/*.ts', { query: '?raw', eager: true })` and fails for any file that renders an
    `ocelle-*` tag without importing its entry, imports an entry it does not render, imports the root or `browser.js`,
    or names a retired Spec Kitty library tag or class family (spec US2 scenario 1; Studio `sk-*` element tags and the
    #201 breadcrumb files excluded by explicit lists). It asserts a minimum file count and the presence of named known
    files, so an empty glob fails, and rejects one planted-defect fixture per rule. The mission-shell twin is
    `packages/mission-shell/test/logic/ocelle-registration.test.ts`, in the Node `logic` project that the active
    mission-shell gate runs.
  - **Retired-selector guard** (spec US2 scenario 1, SC-008; PLAN-TESTABILITY-1-003):
    `packages/mission-ui/test/retired-selectors.test.ts` and `packages/mission-shell/test/logic/retired-selectors.test.ts`
    fail while any test source of their package names a retired library tag or class selector, so an absence assertion
    cannot pass vacuously after the swap; each re-pointed assertion keeps its meaning on the Ocelle tag. **One module
    holds the retired names**: `packages/mission-ui/test/support/retired-names.ts` (mission-ui) and
    `packages/mission-shell/test/support/retired-names.ts` (mission-shell, a copy, because the shell's tests never reach
    mission-ui) export the 12 retired tags and 10 retired class prefixes: the 9 class families of spec US2 scenario 1
    plus `sk-pill-tag`, which is a retired tag and also a retired class prefix (the E-29 `button.sk-pill-tag` use), so
    a class use of it is caught as well as the tag (analysis U2). The guards themselves,
    the static guard and the runtime helpers (`test/support/ocelle-registered.ts`, `test/shell/ocelle-registered.ts`)
    import their names from that module and write none literally. **Files read**: every `*.ts` file under the
    package's `test/` directory (mission-ui `import.meta.glob('./**/*.ts', { query: '?raw', eager: true })` from
    `test/`; mission-shell the same glob from `test/logic/` over `../**/*.ts`), so JSON fixtures such as
    `public-surface.base.json` are not read. **Excluded by name, nothing else**: the package's
    `test/support/retired-names.ts`; the planted retired-tag fixture of the static guard
    (`packages/mission-ui/test/fixtures/registration/retired-tag.ts`; mission-shell's is a `.svelte` file, not read);
    and the guard's own planted fixture `test/fixtures/retired-selectors/absence-assertion.ts`. The #201 list lets the
    `sk-breadcrumbs*` family (and no other) appear in the test files that pin the two kept trails
    (`sk-work-package-screen.a11y.test.ts`, `sk-work-package-screen.events-4.test.ts`, `sk-pipeline-screen.test.ts`);
    Studio `sk-*` element tags are not retired names. The guard fails if an excluded path matches no file, asserts a
    minimum file count, and rejects its planted fixture when that fixture is read explicitly.
    **Retired names per group** (analysis U5): the module groups the names by the phase-2 group that swaps them (G1
    notice, metric, status indicator, form input; G2 button and pill tag, tag and class prefix; G3 page header, section
    header, card; G4 context sidebar, personal rail; G5 action row; G6 the facts, empty-state, progress, data-table and
    event-timeline prefixes; G7 the segmented-choice, workflow-board and workflow-lane prefixes). The `sk-breadcrumbs`
    prefix is the one name no group swaps: gap #201 keeps both trails, so it is placed in G7 to enter the checks last,
    and from then on only the #201 allowances apply to it; G7 makes no breadcrumb swap (analysis L10). The module
    exports `retiredThrough(group)`, the names of that group and every earlier one. In mission-ui both guards and every
    runtime-helper call check `retiredThrough(<group>)` for the groups swapped so far: G1's red adds them at `G1`, and
    each later group's red advances every existing check to its own group. The advanced static guard and helper calls
    fail at that red (the group's names still render) and pass at its green; the advanced retired-selector guard holds
    at the red, which re-points the group's selectors, and is declared a regression check in `red-G<n>.md`; so does
    the G1 retired-selector guard that G1's red adds, because the same red re-points every G1 selector, and it is
    declared a regression check in `red-G1.md` (analysis L11). No check of
    a later group's name fails between G1 and G6. At the phase-2 head every check uses `retiredThrough('G7')`, all 12 tags and 10 prefixes
    (T050 checks it). The planted retired-tag and absence-assertion fixtures name a G1 tag. The mission-shell static
    guard and helper (G8's red) and retired-selector guard (phase 3) use the full set.
  - **Runtime helper, FR-014** (registration only, not where it comes from: every Studio element test loads
    `src/index.ts`):
    `packages/mission-ui/test/support/ocelle-registered.ts` takes the expected `ocelle-*` tag set of a view state and
    the group the call covers, asserts the set is non-empty and equal to the set rendered under the element it was
    called on, in its light tree and every shadow tree below it, nested Studio elements' shadow trees included
    (analysis L12), that each is registered, and that no retired library tag or class of `retiredThrough(<group>)` appears. The
    existing state tests call it per view state, from the first group whose swap renders an `ocelle-*` tag in that
    state. **#201 allowance** (fork PLAN-A11Y-1-004 a, analysis I5 = a), the same as the two guards': the helper does
    not report an `sk-breadcrumbs*` class on the breadcrumb trail's `nav` (`nav.sk-breadcrumbs`) or its descendants
    when that `nav` is in the shadow root of `sk-work-package-screen` (`header-parts.ts`) or `sk-pipeline-screen`
    (`pipeline-parts.ts`), whatever element the helper was called on; an `sk-breadcrumbs*` class anywhere else, and
    any other retired tag or class inside the trail, still fails, so the WP and pipeline view-state calls pass with
    both trails kept once their group reaches `G7` (the group whose names include the unswapped `sk-breadcrumbs`
    prefix, analysis L10). **Mid-phase expected sets** (analysis U5, L12): a group's red updates the expected set (and
    advances the group) of every existing helper call whose rendered subtree, nested Studio elements' shadow trees
    included, gains or loses an `ocelle-*` tag through that group's green, so a call on an ancestor (the shell, a
    screen hosting nested Studio elements) is updated too; the updated call fails at the red, is listed in
    `red-G<n>.md` among the group's failing tests (by the parent rule of § Evidence when it already fails at the red
    commit's parent, analysis I7 = a as corrected by I8 and ARCH-005), and passes at the green. No green edits a test.
  - **Lint, active in CI**: `eslint.config.mjs` refuses `@ocelle/elements` and `@ocelle/elements/browser.js` across
    `packages/*/src` (G1), and the shell layering block (`eslint.config.mjs:481-497`) extends to `@ocelle/elements`
    and `@ocelle/elements/*` for `core/`, `controller/` and `intents/` (phase 3). **How the rule is merged**
    (ARCH-002): in flat config the last block matching a file replaces `no-restricted-imports` options, and three
    blocks already set it for files under `packages/*/src` (the elements block, `:448`, story-support; the shell
    boundary block, `:462`, `SHELL_BOUNDARY_PATTERNS`; the shell layering block, `:481`). So the two `@ocelle` paths
    are declared once, in one shared constant (the re-spread pattern `eslint.config.mjs:68-69` records for
    `SHELL_BOUNDARY_PATTERNS`), spread into each of those three blocks next to their own paths and patterns, plus one
    block for `packages/*/src/**` carrying only the constant, placed before the three, for every other file (stories,
    `fixtures.ts`, `src/index.ts`, the shell files the boundary block ignores). Phase 3 extends the layering block
    with `@ocelle/elements/*` and keeps both the constant and `SHELL_BOUNDARY_PATTERNS` in it.
    `scripts/import-boundaries.test.mjs` (`node` suite, ESLint `lintText` with the repository config) pins the result:
    added in G1's red, it requires the root and `browser.js` imports to be refused in an element file, a shell `ui`
    file, a shell `core/` file and a plain source file (red until G1's green), and keeps an element importing
    story-support, a shell file importing the fixture adapter and a shell `core/` file importing `svelte` refused, and
    a per-element entry allowed, as regression checks; phase 3's red adds the layering cases (a per-element entry
    refused in `core/`, `controller/` and `intents/`). G1's green and quickstart § 3 run it with `pnpm lint`.
  **Storybook (SPEC-2-01):** `preview.ts` imports only `@ocelle/tokens/tokens.css` and the mission-ui manifest, and
  adds a `theme` global (toolbar, default dark) whose decorator sets `data-theme` (fork PLAN-VISUAL-1-002 a); it
  imports no element. Stories get their elements from the component modules they import (and
  `story-support/shell-frame.ts` from its own per-element imports). The static guard covers stories, so a story that
  keeps a Spec Kitty tag fails it.
- **D3 Token loading and the Storybook canvas.** Tests, the missions-screen harness and `preview.ts` import
  `@ocelle/tokens/tokens.css` (research § R2). `preview-head.html` paints `html, body` from Ocelle tokens
  (`background: var(--ocelle-color-canvas)`, `color: var(--ocelle-color-ink)`, `font-family: var(--ocelle-font-sans)`)
  instead of the unresolved `--sk-surface-page`/`--sk-font-sans` (fork PLAN-VISUAL-1-001 a). It defines and uses no
  `--sk-*`, so FR-020 holds; the file is outside `lint:styles`. Its `data-theme` script follows the theme global's
  default (dark).
- **D4 `--sk-*` values.** No rename, addition or re-definition (FR-020). The token gap record is
  `specs/031-mission-ui-on-ocelle/token-gaps.md` (schema in `data-model.md`), built in phase 1 from the code (all 55
  names, use counts, files) and completed in phase 2 (G8's shell tests included) with each failing computed-value test.
  **A listed test (SPEC-2-02)** names: the test file and full test name; the failing assertion with expected and
  received values as vitest reports them; the `--sk-*` property it depends on; the token gap record entry it matches;
  and the phase head SHA of the run. A failing test without a matching token gap entry, or whose failure message does
  not involve a value derived from that property, is not listable and blocks.
  **Never listable** (PLAN-TESTABILITY-1-005): a keyboard or accessibility test (`*.a11y.test.ts`, `*.keyboard.test.ts`,
  and any test asserting focus, a focus ring, role, accessible name, announcement, contrast or forced colours). Each is
  rewritten to an observable that does not depend on a `--sk-*` value (the rewrite table in `contracts/ocelle-mapping.md`)
  and passes at the phase head. A contrast failure under D9 is a blocking token gap the operator handles per screen
  (fork PLAN-A11Y-1-007 a), never a listed test.
  **Other missions until #9** (PLAN-ARCHITECTURE-1-007): see § Complexity Tracking.
- **D5 Tones and announcements.** Studio keeps `BadgeTone` and the shell's tone list; one mapping function per package
  converts at the render boundary: `attention` → `warning`, `recovery` → `info`, `neutral|info|success|danger`
  unchanged. Politeness is kept independent of tone through the notice's documented host role (fork
  PLAN-SVELTE-1-002 a, `ocelle-notice` `politeness()`: host `alert` assertive, `status` polite, else by tone): Spec
  Kitty's polite announce → host `role="status"`; `announce="assertive"` → host `role="alert"`; `announce="off"` → no
  live role and no `announce`. So every notice keeps its politeness, `ConnectionBanner` "reconnecting" included
  (polite, as the presentation contract says).
  `ConnectionBanner.svelte`'s PRESENTATION table stays byte-identical (the line
  `reconnecting: { tone: 'attention', announce: 'polite' },` is the visual plant P-6 anchor that the active
  gate-proof test checks); the shell's mapping function converts tone and announce at render time.
  **Asserted observable** (FR-018, US4 scenario 1, PLAN-TESTABILITY-1-006): the rendered notice is a registered
  `ocelle-notice` whose host role is `status` or `alert` (or no live role for `off`) and whose tone is the mapped
  value; the expected politeness per condition is the unchanged contract value, read through Ocelle's documented rule.
  The live region itself is internal to Ocelle (`live.js`) and is covered by Ocelle's own tests at `ca11119`; Studio
  tests do not observe it. `banners.test.ts` keeps its contract rows and asserts the rendered tone through the mapping
  and the politeness through the host role.
- **D6 Events and public surface.** Studio listeners move to the Ocelle events (`ocelle-action-row-activate`,
  `ocelle-segmented-choice-change`, `ocelle-pill-tag-activate`; native `click` stays for `ocelle-button`). Every
  `ocelle-*` event an in-scope element dispatches is listed in `contracts/ocelle-mapping.md` § Events with its
  decision. Each Studio element stops, at its shadow root and after its own listeners ran, every `ocelle-*` event that
  would cross it, and `sk-mission-shell` stops every `ocelle-*` event at its boundary as it stops
  `sk-action-row-activate` today, so only declared `sk-*` events (and native UI events, as today) leave a Studio element
  or the shell. The undeclared-event audits (`sk-artifact-screen.composition.test.ts:39`,
  `sk-mission-shell.test.ts:875-889`) record every composed `CustomEvent` leaving a host, whatever its prefix, and
  assert each is a manifest event; their positive control stays. Studio events are dispatched as before, once per
  action, same payload, `bubbles`, `composed`.
  **Surface test (FR-016):** compares the regenerated `custom-elements.json` public surface (tags, attributes,
  properties and their types, slots, parts, events and their recorded payload types) with a fixture extracted from the
  manifest at the mission's base commit, the commit in `reviews/phase-1/base.sha` (the branch head before phase 1,
  after the step-0 merges), not at the phase-1 head, so a surface change made in phase 1 is caught (analysis I2)
  (`packages/mission-ui/test/fixtures/public-surface.base.json`, committed in G1's red commit, ARCH-001). It fails on
  any difference: a member removed, renamed or added, or a type or recorded payload type changed (analysis U1); the
  only allowed difference is the `value` description of `sk-filter-toggle-group`. Private and protected members are
  not public surface. The manifest and the shell typings are regenerated with the root `pnpm manifest:generate`
  (mission-ui manifest plus `packages/mission-shell/src/generated/elements.d.ts`) in every green commit that changes a
  manifest input, phase 1 included, so the surface test compares the live manifest at every phase head and the active
  `pnpm manifest:check` gate stays green. The one recorded documentation change is the `value` description of
  `sk-filter-toggle-group` (D7).
- **D7 Element-specific mappings** (full detail in `contracts/ocelle-mapping.md`):
  - `sk-button size="icon"` → `ocelle-button size="compact"` with the glyph in the `icon` slot and a `label`
    (accessible name); `ghost` → `quiet`; `sm` → `compact`. Every icon-only and compact button is in the mapping
    record's inventory (D9 tests it).
  - `sk-action-row`, per use (PLAN-LIT-1-002, PLAN-A11Y-1-002): `icon` takes only pure glyphs (shell tree, nav item);
    text never goes to `icon` (aria-hidden, decorative) or `trailing-text` (rendered only for `layout="record"` links,
    which Studio never uses). Text that an existing test asserts in the row's accessible name goes to the default slot
    (the board card's WP id, state word and subtask progress, `sk-work-package-board.test.ts:315-318`); other text goes
    to `description` or `tags` (the accessible description). Former `metadata`, `reference` and `supporting` content is
    mapped per use in the record. `?selected` → `current="page"`; `aria-busy` → `busy`; `selectable` dropped. The nested
    retry button in `sk-projects-screen/row-parts.ts:178` (old `controls` slot) moves out of the row to a sibling cell
    of the row's layout grid, because Ocelle's row is one control; its keyboard order and name are pinned by test.
  - **Static rows** (fork PLAN-FRESH-1-002 a): rows that were not activatable (shell tree folders inside `<summary>`
    and non-routable leaves, projects not-openable, loading and unavailable rows, WP file rows) are rendered in
    Studio's own non-interactive markup, not as `ocelle-action-row`; the folder's `<summary>` stays its only control.
    That markup, like the moved retry cell, stays in the element's existing source files: no new file under
    `packages/mission-ui/src` or `packages/mission-shell/src` (the stand-in check of quickstart § 6 admits none,
    analysis L7).
    Recorded as a gap (ocelle-action-row has no static mode at `ca11119`, #202) under an operator-approved exception
    with sunset #202. The existing tests that pin it (`sk-projects-screen.a11y.test.ts:114-131`,
    `sk-projects-screen.edge.test.ts:191-199`, the shell-tree summary tests) keep their assertions.
  - `sk-status-indicator` → `ocelle-status-indicator`, which has no slot (PLAN-A11Y-1-003): the indicator becomes a
    sibling dot (named by `label` or decorative), and the glyph, phase label, status text and "Loading mission" are
    rendered beside it in Studio's markup. A red test asserts that text by accessible name or role query and a
    non-zero box, not by light-DOM `textContent`.
  - Header slots: `title` → `heading`, `supporting` → `description`, `action`/`metadata` → `actions`; an eyebrow-only
    section header → `variant="eyebrow"`; `sk-card` header content → the `header` slot.
  - `sk-context-sidebar` → `ocelle-context-sidebar`, whose host is the navigation landmark (fork PLAN-A11Y-1-005 a):
    the sidebar's own landmark replaces the inner 'Section navigation' nav (no nesting); the host's `label` is
    'Section navigation', so the navigation landmarks keep their names and the expanded shell has no complementary
    landmark (a listed change, D13).
  - `sk-form-input`: live search keeps listening to native `input` (composed); a red test pins that typing updates the
    filter before commit.
  - `sk-filter-toggle-group` renders `ocelle-segmented-choice joined` with one `ocelle-segment` per option, maps
    `ocelle-segmented-choice-change` to `sk-filter-change`, and drops its hand-computed row rounding (E-14) and its raw
    segmented buttons (E-01). It takes Ocelle's model (fork PLAN-A11Y-1-001 a): a `toolbar` named by its label, one
    roving tab stop, arrows and Home/End, exactly one segment pressed; `value` with an id that matches no option keeps
    the press instead of pressing none (recorded under FR-015, the manifest description changes).
  - `ocelle-workflow-board` and `ocelle-workflow-lane` (fork PLAN-A11Y-1-001 a): the board region is named from the
    board's `label` (the board heading's text) and is a tab stop only while overflowing; each lane is a group named by
    label and count, with no heading. Listed changes, D13.
  - **Breadcrumbs** (fork PLAN-A11Y-1-004 a): `ocelle-breadcrumbs` has no activatable or inert non-link crumb at
    `ca11119`. Both trails (the WP screen's Mission crumb, `header-parts.ts:66-77`, and the pipeline's Missions crumb,
    `pipeline-parts.ts:256-263`) keep their current markup and intercepts under an operator-approved exception (gap
    #201): `sk-breadcrumbs*` classes stay in those two files, the WP crumb's `sk-button` becomes `ocelle-button` like
    every button. `ocelle-breadcrumbs` is not rendered. WP-49 (`sk-work-package-screen.a11y.test.ts:424`, `:507`),
    `sk-work-package-screen.events-4.test.ts:98` and `sk-pipeline-screen.test.ts:201` keep their assertions.
  - `--narrow` progress and `--compact` timeline have no counterpart: nearest is `size="compact"` / default, recorded.
  - The E-29 pill (PLAN-LIT-1-005) becomes `<ocelle-pill-tag interactive ?disabled=${view.inert}>${wp.label}</ocelle-pill-tag>`
    with the text slotted and no `title` (Ocelle's own tooltip shows the full text when truncated); the enabled pill
    ellipsizes, the inert (disabled) pill wraps onto further lines (recorded difference). The four pinned declarations
    go with E-29.
- **D8 `::part()` overrides** (SPEC-1-03). Every project rule whose selector targets a part of a swapped Spec Kitty
  element is deleted, not translated, unless the mapping record gives it a keep decision. Keep decisions are allowed
  only for layout-only or non-paint rules on documented Ocelle parts that a test requires. Per rule
  (PLAN-FRESH-1-006): `sk-missions-screen.ts:93-95` `sk-form-input::part(label) { visually hidden }` → kept as
  `ocelle-form-input::part(label)` (a non-paint rule, FR-012), pinned by a G1 test that the label names the field and
  takes no layout space; the open-project dialog's `::part(label)` and `::part(control)` paint, and the pipeline's
  `sk-metric::part(value|label)` paint → dropped; `sk-metric::part(metric)` row layout → `ocelle-metric layout="row"`
  (no part rule). Each deletion is listed in the mapping record with its visible effect.
- **D9 Themes, narrow width, long text, focus and names (SPEC-2-03).** Evidence that can fail, each assertion in the
  red commit of the group whose swap it covers (PLAN-TESTABILITY-1-008; an assertion that already holds before that
  group's green is declared a regression check with no red claim):
  - per-screen ready state under `data-theme="light"` and `data-theme="dark"`: every rendered `ocelle-*` element is
    registered and has a non-zero box (each group's state tests, through the runtime helper);
  - **contrast, per theme** (PLAN-VISUAL-1-005, fork PLAN-A11Y-1-007 a): named text in Studio markup inside Ocelle
    surfaces (headings and primary text in `ocelle-card`, `ocelle-section-header`, `ocelle-page-header`,
    `ocelle-context-sidebar` and `ocelle-workflow-lane`) has at least 4.5:1 contrast against the nearest ancestor with a
    non-transparent background (falling back to the document canvas), in G3 (card, headers), G4 (sidebar) and G7
    (lane). A failure is a blocking token gap for the operator, per screen, never a listed test (D4);
  - narrow width at a 390 px viewport, no horizontal overflow (`scrollWidth <= clientWidth`): the shell frame in G4,
    projects and the work package screen in G5;
  - long text (a 200-character title and a path without spaces), no horizontal overflow and the full text available:
    the E-29 pill in G2 (enabled and inert states), an action row in G5, the WP facts in G6;
  - **icon-only names and visible focus** (PLAN-A11Y-1-010): a G2 red test enumerates every `ocelle-button` with an
    empty default slot across all view states (the inventory in the mapping record) and asserts a non-empty accessible
    name; a focus walk tabs through each screen's ready state and asserts each focused element (resolved through shadow
    roots) has a non-`none` outline or box-shadow that no ancestor clips. It starts in G2 and is extended in each later
    group's red to the controls that group swaps;
  - **Studio-owned focus rules** (PLAN-A11Y-1-006): G1 splits the `outline` shorthand at
    `sk-open-project-dialog/folder-list-parts.ts:50-52` into longhands with a literal `outline-style: solid`; a G1 red
    test asserts each Studio-owned focusable (listbox option, pipeline, source and prose focus rules) shows a non-`none`
    outline with only Ocelle tokens loaded; quickstart § 6 checks that no project `outline` shorthand contains a
    `var()` (an unresolved one invalidates the whole shorthand, style included);
  - stories in both themes (the toolbar's theme global) and at narrow width are reviewed through the `visual` lens.
    Visual differences caused by D4 are expected and are not findings unless they hide content or controls.
- **D10 Bundle and gate evidence (FR-005).** On the phase-4 head, record the dormant gates' own commands, as records
  and not as new CI gates (Q4): `pnpm build-storybook` (build plus the hygiene scan of `storybook-static`),
  `pnpm typecheck` (`pnpm -r`, including Storybook's `preview.ts`), `pnpm test` (the `unit-tests` gate), and
  `node --test scripts/stylelint-exceptions.test.mjs`, each with pass/fail counts and the listed tests (D4). The active
  gates (`pnpm lint`, `pnpm lint:styles`, `pnpm manifest:check`, `pnpm lint:no-io && pnpm test:no-io`) are run at each
  phase head. The `visual` harness's Inter assertion (`apps/storybook/tests/visual/stories.visual.spec.ts:93-96`) fails
  once preview loads Ocelle tokens, which provide only Schibsted Grotesk; it is handed to #17 with the baseline
  regeneration (fork PLAN-VISUAL-1-003 a) and recorded in the mapping record § Hand-offs.
- **D11 Exceptions** (FR-022). The full list is research § R7. Every entry this mission retires, eslint `classOnly`
  overrides included, is retired, re-worded or kept in phase 4, after re-reading both registers for any entry that
  names a swapped element. Each grant the mission keeps names, in the mapping record § Exceptions, a selector that
  still exists in its file, so a stale grant shows at review (stylelint scopes by file, and an unused `classOnly`
  prefix reports nothing, so a stale grant fails no lint). The breadcrumb parts of E-03 and E-17 stay, re-worded with
  sunset #201; static-row markup (#202) gets an entry only if a lint rule requires one, added in the same commit with
  sunset #202. Phase 2 changes no existing entry of `stylelint.config.mjs`, and of the existing entries of
  `eslint.config.mjs` only the R4 allowlist: the greens drop the CSS, markup and class uses (E-14's row rounding,
  E-01's raw buttons, the part rules of E-21, E-29, E-31 and the rest, and the class families of the `classOnly`
  overrides: shell-parts progress, projects progress, the Drift families, E-02, E-03, E-17, E-27 and the
  `sk-segmented-choice` row of the E-01 block), and their grants and overrides stay until phase 4 (analysis I1 = a for
  the stylelint grants, I4 = a for the `classOnly` overrides; the whole E-01 block, its `classOnly` row included, is
  retired in phase 4, L6). So every case of `scripts/stylelint-exceptions.test.mjs` passes at each phase-2 head.
  Phase 4's red flips each case that pins a retired entry to a refusal case: the stylelint grants (E-14 included) and
  the ESLint cases that pin a retired override (the E-17 granted-prefix rows other than `sk-breadcrumbs` in
  `header-parts.ts`, the E-27 granted-prefix rows, the Drift class rows, the projects `sk-progress` rows of the WP06
  ruling, and the E-29 raw pill button); each fails at the red because phase 2 left the entry in place. Phase 4's
  green retires the entries. eslint and stylelint must pass afterwards.
  **R4 allowlist** (fork PLAN-FRONTEND-1-001 a; operator-confirmed scope, security-lens review of these commits): the
  G2 and G6 green commits that swap artifact-screen markup extend `allowTags`, `allowAttributes` and `allowListeners`
  of `sk/markdown-template-attributes` (`eslint.config.mjs:200-262`) with `{ name, reason }` entries for exactly the
  Ocelle tags, attributes and the `@ocelle-pill-tag-activate` listener the swapped parts use, remove `sk-button`,
  `sk-notice`, the `tone`/`announce` values and the E-29-only entries as each stops being used, and update the pinned
  lists in `gates/markdown-lint.selftest.ts` (the clean case and the exact `allowTags` list, `:386-397`) in the same
  commit. The never-list (`href`, `src`, `srcset`, `srcdoc`, `style`, `ping`, `on*`) is unchanged, and listing text
  stays in slotted text, `title` or `aria-label` only (the pill's text is slotted, D7).
- **D12 Documentation** (FR-023). mission-ui and mission-shell READMEs describe token loading (`tokens.css`), the
  registration rule of D2, and the mapping record. The lint messages that send authors to "the sk-* elements"
  (`eslint-rules/index.mjs:29` and `:33`, `eslint.config.mjs:524`) are re-worded to name the Ocelle elements, keeping
  the leading `Raw <button>` and `class= is forbidden` text that `eslint.config.mjs:22,29` filter on; eslint and
  `pnpm test:no-io` run afterwards.
  **Sheet modules** (PLAN-CORRECTNESS-1-004): phase 1 removes the ten `@spec-kitty/styles` imports and replaces each
  sheet built from them with an empty `CSSStyleSheet`, keeping every export name, so no consumer's `static styles` and
  no test import changes in phase 1 (`sk-artifact-screen.inspector.test.ts:14` keeps importing `pillTagSheet`; its
  sheet assertions are recorded in the load baseline). Each export is then removed, with its consumers' references, in
  the group that swaps its family: `pillTagSheet` in G2 (the inspector test's sheet case is rewritten against the
  Ocelle pill there); `emptyStateSheet`, `factsSheet`, `eventTimelineSheet`, `dataTableSheet` and `progress-sheet.ts`
  in G6; `segmentedChoiceSheet`, `workflowBoardSheet`, `workflowLaneSheet` and `breadcrumbsSheet` in G7 (the two
  breadcrumb trails lose the library sheet, recorded under #201). `library-sheets.ts` is deleted at G7's green.
- **D13 Listed keyboard and accessibility changes** (forks PLAN-A11Y-1-001 a and PLAN-A11Y-1-005 a; spec FR-019,
  SC-006). Exactly these existing assertions change their expected behaviour; every other keyboard or accessibility
  assertion keeps its expected values. Each is recorded in `contracts/ocelle-mapping.md` § Listed changes with its old
  and new behaviour, and each new behaviour is pinned by a red test in G7 (G4 for the landmark):
  - `sk-filter-toggle-group.test.ts:176-188` six tab stops → one roving tab stop, arrows and Home/End;
  - `sk-filter-toggle-group.test.ts:53`, `:82`, `:150`, `:222` `role="group"` in the shadow root → the host's
    `toolbar` role and name, read through the accessibility tree;
  - `sk-filter-toggle-group.test.ts:73-78` none pressed for an unmatched value → the press is kept (FR-015 record);
  - `sk-filter-toggle-group.test.ts:401-413` ring on an `HTMLButtonElement` with a `--sk-border-focus` colour → the
    focused `ocelle-segment` host shows a ring (`::after` outline style not `none`, non-zero width), no `--sk-*` value;
  - `sk-work-package-board.test.ts:98-117` and `:120-128` lane section labelled by its `h3`, count hidden with a spoken
    sibling → lane group named by label and count, no heading;
  - `sk-work-package-board.test.ts:399-458` `.sk-workflow-board__scroller` with `role="region"`, `tabindex="0"` and
    `aria-labelledby` the heading → `ocelle-workflow-board` region named from its `label`, a tab stop only while
    overflowing, read through the accessibility tree;
  - `sk-mission-shell.test.ts:266-275` one complementary landmark at 1280 px → none; the navigation landmarks stay
    ['Global navigation', 'Section navigation'] (the sidebar host's own landmark).
  Other keyboard or accessibility tests that assert a Spec Kitty internal are rewritten to the documented observable
  named in the mapping record's rewrite table, keeping the asserted behaviour (spec Edge Cases).

## Squad round 1 decisions (operator, 2026-12-30, all (a); relayed by the orchestrator)

| Fork | Decision | Where |
|---|---|---|
| PLAN-A11Y-1-001 filter group, board, lane model | Ocelle's model; FR-019, SC-006 and FR-015 amended for exactly the listed assertions | spec FR-015, FR-019, SC-006; D7, D13 |
| PLAN-A11Y-1-004 breadcrumbs | Gap for event crumbs, current markup kept under an operator-approved exception, issue #201 | spec FR-009, FR-022; D7, D11, D12 |
| PLAN-A11Y-1-005 sidebar landmark | Sidebar landmark replaces the inner nav; landmark test changed under D13 | D7, D13 |
| PLAN-A11Y-1-007 contrast failures | Blocking token gap per screen, not listable | D4, D9 |
| PLAN-FRESH-1-002 static rows | Studio non-interactive markup, gap #202, `<summary>` the folder's only control | D7, D11 |
| PLAN-FRONTEND-1-001 R4 allowlist | Edited in the G2/G6 green commits within this mission, security-lens review | D11, § Phases |
| PLAN-SVELTE-1-002 reconnecting politeness | Table line byte-identical, render-time mapping, politeness through host role | D5 |
| PLAN-VISUAL-1-001 canvas | `preview-head.html` painted from Ocelle tokens | D3 |
| PLAN-VISUAL-1-002 light-theme stories | Theme global in `preview.ts`, default dark, no new stories | D2, D9 |
| PLAN-VISUAL-1-003 Inter assertion | Recorded and handed to #17 | D10 |
| PLAN-ARCHITECTURE-1-001 prerequisite interface | Pinned in § Phases step 0, checked against 032's plan before phase 1 | § Phases |

Fix pass 2 (operator decisions relayed by the orchestrator; source: the relay for squad round 1 fix pass 2):

| Decision | Where |
|---|---|
| O-1 (a): 032 makes a story suite run `gates/**/*.selftest.ts` when `gates/**` changes (032's D-2) | step 0, § Open questions |
| Selection pin and transition flag: only `packages/mission-ui/test/**` selects `mission-ui` before 031; 031's phase 1 flips 032's one-line flag; then `packages/mission-ui/**`, `vendor/ocelle/**` select `mission-ui` and `packages/mission-shell/**` selects mission-shell's `unit` | step 0, phase 1 task, Constraints |
| Pin corrections sent to 032: commands, transition on `main`, exit 2 with a missing-package signal or a browser-start cause, `STORY_BROWSER_CACHE` (default `PLAYWRIGHT_BROWSERS_PATH`) | step 0 |
| #203 stays separate and lands on `main` before phase 3; 031 does not fix it (superseded at fix pass 3: before phase 1, O-2 (a)) | step 0, phase 3, research § R4 |
| research § R4 corrected: 121/183 `unit` and 6/9 `perf` files fail to load on `main`, 62 `unit` (919 tests) and 3 `perf` load and pass; offline start via a per-run `PLAYWRIGHT_BROWSERS_PATH`; warm cost about 25 s and 10.5 s | research § R4, Summary, F2, § Evidence, Complexity Tracking |
| Absolute container path removed from research (constitution VII) | research § R4 |

Fix pass 3 (operator decision relayed by the orchestrator; source: the orchestrator's relay of the operator's O-2 decision):

| Decision | Where |
|---|---|
| O-2 (a): #203 lands on `main` before 031's phase 1 (not only before phase 3), run by the orchestrator as lane 033 (branch `claude/033-svelte-align`); the plan assumes 032's `mission-shell` suite owns `packages/mission-ui/**` and `vendor/ocelle/**` (to be checked against 032's approved plan) | step 0, phase 3, § Evidence, Constitution Check VIII, § Open questions, research § R4 |

Analysis fixes (operator decisions relayed by the orchestrator on 2026-12-30; source: `analysis-report.md`):

| Finding | Decision | Where |
|---|---|---|
| C1 phase-1 Storybook preview changes | (a): kept in phase 1 as an explicit operator-approved exception; T001's reason names them; visual lens now, #17's harness later | Constitution Check VIII, § Evidence phase 1, Complexity Tracking; tasks T001, T005 |
| I1 stylelint grants vs. their test cases | (a): every stylelint grant (and the eslint E-01 entry) stays until phase 4; only `classOnly` overrides and the R4 allowlist change in phase 2 (narrowed by I4 = a below: only the R4 allowlist) | D11, § Evidence phase 4; tasks T030, T039, T045, T050, T055, T056 |
| U1 surface test strength | (a): fails on any difference except the one `value` description | D6; tasks T020; quickstart § 4 |
| I2 surface baseline commit | (a): fixture extracted at the mission's base commit (`reviews/phase-1/base.sha`) | D6; tasks T014 |
| U2 `sk-pill-tag` class use | (a): 12 retired tags and 10 retired class prefixes | D2; `contracts/registration.md`; tasks T012 |
| U3 transition-flag path | (a): stays a step-0 item the orchestrator resolves before phase 1 | § Phases step 0, Project Structure; tasks step 0, T008 |
| E1, E2, E3, E4 | (a): constrained fields cited; helper per view state in G4 and G5 plus a completeness record; FR-024 and SC-007 checks | tasks T010, T025, T034, T037, T050, T058, T059; quickstart § 6 |
| L1-L5 | wording fixes | spec FR-022, Assumptions; tasks T004, T006; § Evidence phase 3; `contracts/registration.md` |

Second analysis fixes (operator decisions relayed by the orchestrator on 2026-12-30; source: `analysis-report.md` of
commit `6f28f891`):

| Finding | Decision | Where |
|---|---|---|
| I4 eslint `classOnly` overrides vs. their test cases | (a): every `classOnly` override stays until T056, as I1 = a did for the stylelint grants; phase 2 changes only the R4 allowlist among the existing eslint entries; T055 flips the E-17, E-27, Drift class and projects `sk-progress` cases (and the E-29 raw pill button) | D11, § Evidence phase 4, § Phases phase 2 and 4, Project Structure; research § R7; tasks T030, T039, T042, T045, T049, T055, T056 |
| I3 decision set | US6 scenario 2 lists the data model's set (`stopped`, `kept` added, as the Edge Cases already describe) | spec US6 scenario 2 |
| U4 C1 sunset | the phase-1 Storybook preview exception lasts until #17's visual harness pins the preview | Constitution Check VIII, § Evidence phase 1, Complexity Tracking; tasks header, phase 1 goal, T001, T005 |
| U3 transition-flag path | no change now; re-checked against 032's approved plan at step 0, as planned | (unchanged) |
| L6 E-01 block | the whole E-01 block, its `sk-segmented-choice` `classOnly` row included, stays until T056 | D11; tasks T045, T056 |
| L7 stand-in check | static-row markup and the moved retry cell stay in existing source files; the check's allowed list is unchanged | D7; tasks T039, T059; quickstart § 6 |
| L8 `New red test` column | added to the seeded § Listed changes table | `contracts/ocelle-mapping.md` |

Third analysis fixes (operator decisions relayed by the orchestrator on 2026-12-30; source: `analysis-report.md` of
commit `6bc4e781`):

| Finding | Decision | Where |
|---|---|---|
| I5 runtime helper vs. gap #201 | (a): the runtime helper gets the guards' #201 allowance, `sk-breadcrumbs*` only, only on the two kept trails (the trail `nav` in the shadow roots of `sk-work-package-screen` and `sk-pipeline-screen`); applies fork PLAN-A11Y-1-004 (a) | D2; `contracts/registration.md` § Runtime helper; tasks T013 |
| U5 helper between G1 and G6 | retired names grouped by phase-2 group, `retiredThrough(group)`; both guards and every helper call check the groups swapped so far and are advanced by each group's red, all at `G7` at the phase-2 head; each group's red updates the expected sets of earlier helper calls in the views its swap touches; helper calls added to G2 and G7 | D2; `contracts/registration.md` § Guards; tasks T012, T013, T015, T018, T019, T023, T027, T031, T034, T037, T040, T043, T049 |
| I6 phase-4 head | phase 4 also ends at the operator's phase gate when only D4-listed tests fail (T057's README edits select both suites) | F3 (a); tasks phase 4 independent test, Implementation strategy |
| L9 spec Background | the I3 change of US6 scenario 2 is recorded in the Background note | spec Background |
| U3 transition-flag path | no change now; re-checked against 032's approved plan at step 0 | (unchanged) |
| U4 operator id | recorded by the orchestrator at the tasks gate | (unchanged) |

Fourth analysis fixes (operator decisions relayed by the orchestrator on 2026-12-30; source: `analysis-report.md` of
commit `33199fa7`):

| Finding | Decision | Where |
|---|---|---|
| I7 group red evidence vs. baseline tests | (a): a test that already fails in `load-baseline.md` also counts as failing at a group's red when its first failing assertion at the red differs from the one `load-baseline.md` records (compared by source text and vitest's message, not line number alone); a baseline test still failing first on its recorded assertion does not count | data-model.md § Group red evidence; § Evidence phase 2, D2 mid-phase expected sets, Complexity Tracking; `contracts/registration.md`; tasks header, § Checks between G1 and G6, T024 |
| L10 `sk-breadcrumbs` in G7 | placed in G7 because #201 keeps it unswapped, so it enters the checks last and only the #201 allowances apply to it; G7 makes no breadcrumb swap | D2; `contracts/registration.md` § Retired names; tasks T012 |
| L11 G1 retired-selector guard | holds at G1's red (the same red re-points every G1 selector) and is declared a regression check in `red-G1.md` | D2; `contracts/registration.md`; tasks § Checks between G1 and G6, T019, T024 |
| L12 helper scope | the expected set covers the light tree and every shadow tree under the called element, nested Studio elements' included; a group's red updates every call whose rendered subtree gains or loses an `ocelle-*` tag, ancestor calls included | D2; `contracts/registration.md` § Runtime helper; tasks § Checks between G1 and G6 |
| U3 transition-flag path | no change now; re-checked against 032's approved plan at step 0 | (unchanged) |
| U4 operator id | recorded by the orchestrator at the tasks gate | (unchanged) |

Execution architecture receipt 1 and fifth analysis fixes (operator decisions relayed by the orchestrator on
2026-12-30; source: `reviews/execution/architecture-1.json`, its decision record `architecture-1-decision.md`, and
`analysis-report.md` of commit `1056ee33`):

| Finding | Decision | Where |
|---|---|---|
| ARCH-001 scaffolds hold test paths | remediate: scaffolds hold only non-test paths (phase 2 `src/logic/ocelle-tone.ts`; phases 3 and 4 none); the support modules, `public-surface.base.json` and the planted fixtures go in the first red commit of their phase (G1's red, the phase-3 red), which `red.sh` admits once lane 032 adds `packages/mission-ui/test/**` to `test_pathspec` (checked at step 0) | § Evidence, Project Structure, § Phases step 0, D6; research § R4; tasks header, step 0, T012-T017, T024, T047, T051-T053 |
| ARCH-002 `no-restricted-imports` merge | remediate: one shared constant for the root and `browser.js` paths, spread into the elements, shell boundary and shell layering blocks, plus one earlier block for the remaining files; `scripts/import-boundaries.test.mjs` pins it (G1 red, extended in phase 3) and quickstart § 3 runs it | D2; `contracts/registration.md` § Lint; quickstart § 3; tasks T018, T025, T052, T054 |
| ARCH-003 shell browser tests red at phase 2's head | (a): the `ConnectionBanner.svelte` and `RefreshButton.svelte` swaps, the mission-shell workspace link (`package.json`, `pnpm-lock.yaml`) and the `banners`, `refresh` and `props` test updates move into phase 2 as the last group G8; phase 3 keeps the shell guards, the standalone registration test and the shell layering lint, its red failing on the new layering cases with the guards and standalone test as regression checks (operator, decision record of receipt 1); amended by the sixth analysis pass's C2 = (a) below | F2 (a) as amended, § Evidence, § Phases, Project Structure, Constitution Check II; data-model.md Load baseline and Group red evidence; research § R5; tasks phase 2, T009, T046-T054 |
| ARCH-004 = analysis U3 transition-flag path | remediate: the flag is `export const BROWSER_SELECTS_SOURCE = false;` in `tooling/speckit/bin/story-suites.mjs` (032's approved plan D3, no synced copy); T008 names it; the scope-check admission is dropped (the implement role already has `*`); step 0 still checks 032's plan as merged | Constraints, § Phases step 0 and phase 1, Project Structure; tasks step 0, T008 |
| ARCH-005 = analysis I8 red comparison point | remediate: a test counts at a red when it fails there and not at the red commit's parent, or fails at both with a different first failing assertion; for G1 the parent failures are `load-baseline.md`; the red commit is tests-only, so the difference is the red's | data-model.md § Group red evidence; § Evidence phase 2, D2, Complexity Tracking; `contracts/registration.md`; tasks header, § Checks between G1 and G6, T024, T053 |

Sixth analysis fixes (operator decisions relayed by the orchestrator on 2026-12-30; source: `analysis-report.md` of
commit `3f28f866`):

| Finding | Decision | Where |
|---|---|---|
| C2 shell self-registration without a red | (a): the shell static guard (`test/logic/ocelle-registration.test.ts`, with `test/support/retired-names.ts` and the planted registration fixtures) and the standalone registration test (with the shell-local helper `test/shell/ocelle-registered.ts`) move into G8's red, so they fail before G8's green adds the per-element imports and G8's green turns them green; phase 3's red keeps the shell retired-selector guard (with its absence-assertion fixture) and the layering cases of `scripts/import-boundaries.test.mjs`. G8 and phase 3 renumbered: the former T050's static guard and the former T051 → T047, T047 → T048, T048 → T049, T049 → T050, the former T050's retired-selector guard → T051; T052-T059 unchanged | D2; § Evidence phase 2 (G8) and phase 3; Project Structure; § Phases phase 2 (G8) and phase 3; F2; Constitution Check note; `contracts/registration.md`; data-model.md § Group red evidence; tasks header, phase 2 goal, T046-T053, Dependencies, Parallel examples, Implementation strategy |
| U6 G8 red under-specified | remediate: G8's red re-points every assertion and name on the two swapped elements: `refresh.test.ts:33-34` to `quiet` and `compact`, `banners.test.ts:60` to the host role, `:62` to the default-slot text, every `sk-notice`/`sk-button` name in the three shell test files (comments and messages included) reworded; the `refresh: <name> has none` cases are regression checks in `red-G8.md` against the positive control at `refresh.test.ts:72-78` | § Evidence phase 2 (G8), § Phases G8; tasks T046, T048, T051 |
| L13 G1 parent failures and the `node` suite | remediate: T009 also records the `node` suite's failures (or none) at phase 1's head in `load-baseline.md`; a suite `red.sh 2 phase` runs at G1's red that `load-baseline.md` does not cover takes its parent failures from a run at the scaffold commit | § Evidence phase 2; data-model.md § Group red evidence; tasks T009, T024 |
| L14 G8 lockfile selects every suite | remediate: G8's `pnpm-lock.yaml` change makes `tdd-check.sh 2` run every suite (`node`, `contract`, `cargo`, `mission-shell`, `mission-ui`); a failure outside the D4 list there (for example the cargo flake #62, no retry) is recorded by the reviewer for the operator's phase gate as usual | § Evidence phase 2; tasks phase 2 independent test, T050, Implementation strategy |
| U4 operator id | recorded by the orchestrator at the tasks gate | (unchanged) |

## Forks for the operator (decided 2026-12-30: F1 a, F2 a, F3 a)

**F1 - How is this mission's test evidence produced?** (research § R4)

- **(a) Recommended: a prerequisite governance change lands first.** A separate `governance-security` change (#69,
  widened) adds a `mission-ui` story suite (mission-ui's vitest `unit` and `perf` projects in Chromium, using the
  shared cached browser offline) and turns on mission-shell's `unit` project in the `mission-shell` suite, with a
  browser-start error mapped to exit 2. It lands on `main`; this branch merges `main` (orchestrator-confirmed) before
  phase 1. This mission changes no tooling except flipping 032's transition-flag line in phase 1 (operator decision,
  fix pass 2). The interface is pinned in § Phases step 0.
- (b) No tooling change: implementers run the suites by hand and commit redacted logs per red and green commit;
  `tdd-check.sh` reports only svelte-check and mission-shell's `logic` project; every phase ends by operator
  acceptance (`accept.sh`), with the reviewer judging the hand-run logs. Weaker evidence, more gates.
- (c) Fold the suite change into this mission as its first phase: it touches `tooling/speckit/`, which the
  architectural class and scope roles do not cover; needs re-triage.

**F2 - Phase shape.** (research § R4: 121 of 183 `unit` and 6 of 9 `perf` files do not load while any import remains; `tdd-check.sh` requires the whole
selected suite green at a phase head)

- **(a) Recommended: four phases** (§ Phases): 1 load (runner-setup exemption), 2 all mission-ui swaps in one phase
  with a red/green commit pair per import group, 3 mission-shell, 4 records, exceptions, docs and bundle evidence.
  One large review in phase 2, every phase head green except the D4-listed tests. (Amended by ARCH-003 (a): the
  mission-shell swaps are phase 2's last group G8; phase 3 keeps the shell guards and layering lint. Amended by the
  sixth analysis pass's C2 (a): the shell static guard and the standalone registration test are in G8's red; phase 3
  keeps the shell retired-selector guard and the layering lint.)
- (b) One phase per import group (seven mission-ui phases): smaller reviews, but every intermediate phase head has the
  other groups' tests failing, so each ends by operator acceptance with those failures listed.

**F3 - Sequencing with #9, knowing the scale of D4.** All 734 project-CSS uses of 55 `--sk-*` names resolve to
nothing until #9: screens lose project spacing, colours and type set by project CSS (Ocelle elements keep their own
look), and computed-value tests are listed and handed to #9 (SPEC-1-04).

- **(a) Recommended: accept, as Q2 and SPEC-1-04 decided;** #9 is the next mission after this one and the 016/017
  visual work waits for it. Phases 2, 3 and 4 heads report the listed tests as failing (phase 4 because T057's README
  edits select the `mission-ui` and `mission-shell` suites, analysis I6), so those phases end by operator acceptance
  unless no test is listed.
- (b) Keep this branch unmerged until #9's mission is ready, then land both back to back.
- (c) Re-triage to fold #9's mapping table into this mission (scope and semver grow).

## Evidence (F1 a, F2 a)

Tooling facts (PLAN-ARCHITECTURE-1-002, corrected by ARCH-001): `red.sh` accepts the labels `phase` and `fix-N` and
replaces an earlier line with the same label, so `tdd-check.sh` sees only a phase's last recorded red; a red commit may
change only `test_pathspec` files; `scaffold.sh` records at most one scaffold commit per phase, before the red, and
refuses one that changes any `test_pathspec` file (`scaffold.sh:21-24`, `common.sh:95-98`). `test_pathspec` already
holds `packages/mission-shell/test/**`, and lane 032 adds `packages/mission-ui/test/**` (032's plan D3; checked at
step 0), so after step 0 every file under either test tree, `test/support/*.ts` and `test/fixtures/**` included, is a
test path: it goes in a red commit, never in a scaffold. A red commit runs without the dependency overlay, so a
package a red test needs is committed before the red; no red of this mission imports a package that is not already
linked (G8's workspace link comes with its first use, in G8's green).

- Phase 1: `reviews/phase-1/tdd-exempt.md`, kind `runner-setup`: before phase 1, 121 of 183 mission-ui `unit` files
  and 6 of 9 `perf` files fail to load on a bare `@spec-kitty` import and the suite exits 2 (62 `unit` files with 919
  tests and 3 `perf` files load and pass, research § R4); phase 1 changes only import lines, the sheet construction
  lines of the two sheet modules (D12), `preview.ts`, `preview-head.html`, the regenerated manifest and typings, and
  the one transition-flag line of 032's tooling (operator-approved), so the suite loads. The reviewer checks that phase 1 changes no assertion and no rendering logic of mission-ui or mission-shell.
  **Operator-approved exception (analysis C1 = a, 2026-12-30)**: the preview changes are new Storybook behaviour, not
  import fallout: `preview.ts` adds a `theme` toolbar global (values `light`/`dark`, default `dark`) whose decorator
  sets `data-theme` on the document (D2, fork PLAN-VISUAL-1-002 a), and `preview-head.html` paints `html, body` from
  Ocelle tokens and defaults its `data-theme` script to `dark` (D3, fork PLAN-VISUAL-1-001 a). No test in this mission
  can fail first for them (Storybook has only the dormant `visual` harness). The operator keeps them in phase 1: the
  reviewer judges them with the `visual` lens. The exception lasts until #17's visual harness pins the preview (its
  sunset, analysis U4). `tdd-exempt.md`'s reason names these changes as they are, and that end condition. The full mission-ui and
  mission-shell runs at phase 1's head are recorded (`reviews/phase-1/load-baseline.md`: every failing test with its
  first assertion), and become the baseline phase 2 must turn green.
- Phase 2:
  - **Scaffold** (`scaffold.sh 2`): `src/logic/ocelle-tone.ts` with its signature and no behaviour, and nothing else
    (ARCH-001).
  - **Per-group red/green pairs G1-G8** (§ Phases), each red changing only test paths. G1's red commit also carries
    the support modules and fixtures: `test/support/retired-names.ts` (the one module naming retired tags and
    families, D2), `test/support/ocelle-registered.ts` (the runtime helper, reviewed against
    `contracts/registration.md`), `test/fixtures/public-surface.base.json` (D6) and the planted-defect fixture modules
    under `test/fixtures/registration/` and `test/fixtures/retired-selectors/absence-assertion.ts`; they are support,
    not tests, and claim no red. The pairs are history for the reviewer: only the last `phase` red is recorded by
    `red.sh` and checked by `tdd-check.sh`. For each group's red, the implementer writes `reviews/phase-2/red-G<n>.md`
    (redacted) listing the failing test ids, taken from the story reporter's per-file results at the red commit, each
    with its first failing assertion at the red, and the failures at the red commit's parent (G1: the scaffold commit,
    whose failures are those of `load-baseline.md`, since the scaffold adds only a module no test imports yet;
    `load-baseline.md` records the `node` suite beside mission-ui and mission-shell, because G1's red adds
    `scripts/import-boundaries.test.mjs` and `red.sh` then runs the `node` suite, and a suite it does not cover takes
    its parent failures from a run at the scaffold commit, analysis L13; G2-G8:
    the previous group's green commit, run with the same story suites). A test id counts when it does not fail at the
    parent, or when it fails there and its first failing assertion at the red differs from its first failing assertion
    at the parent (analysis I7 = a, corrected by I8 and ARCH-005; compared by source text and vitest's message, not by
    line number alone), in which case the entry also gives the parent's assertion. The red commit changes only test
    paths, so the code at the red and at its parent is the same and every such difference is the red's; comparing with
    `load-baseline.md` from G2 on would not hold, because the earlier greens leave intermediate heads red and move many
    first failures. The reviewer checks that each group's new or changed tests are among them or declared regression
    checks, so a red is never satisfied by failures it did not cause: a test still failing first on the same assertion
    as at the parent does not count (data-model.md § Group red evidence).
  - **G8** (ARCH-003 a, analysis C2 = a): the red re-points every assertion and name on the two swapped elements in
    the mission-shell `banners`, `refresh` and `props` tests to the D5/D7 mapping (`variant="quiet"`,
    `size="compact"`, the host role instead of `announce`, the default-slot text instead of `message`, every
    `sk-notice`/`sk-button` name reworded, comments and messages included; the `refresh: <name> has none` cases
    declared regression checks against the positive control `refresh.test.ts:72-78`, analysis U6), and adds the
    shell's own registration proofs with their support files and fixtures: the static guard
    `test/logic/ocelle-registration.test.ts` (with `test/support/retired-names.ts` and the planted fixtures under
    `test/fixtures/registration/`), which fails on the `sk-notice` and `sk-button` the two components render, and
    `test/shell/standalone-registration.test.ts` (with the shell-local helper `test/shell/ocelle-registered.ts`),
    which fails because nothing registers `ocelle-notice` or `ocelle-button` without mission-ui. The full-shell tests
    alone cannot prove the shell's registration (`MissionShell.svelte:5` imports `@moes-media/mission-ui`, whose
    elements register both tags from G1 and G2 on), so these two tests are G8's proof that the per-element imports
    were added. The green adds the workspace link, the two Svelte swaps and the shell's render-time D5 mapping, and
    turns all of them green. With the transition flag on, every phase-2 change under `packages/mission-ui/**` selects mission-shell's `unit`
    project, and those tests fail from phase 1's head (the unregistered `sk-notice` and `sk-button` take attributes,
    not properties) until G8's green, so G8 is the last group and phase 2's head can be green apart from D4-listed
    tests.
  - `tdd-check.sh` judges the phase; `pnpm manifest:check`, eslint, stylelint and `pnpm test:no-io` are recorded at the
    phase head. G8's green changes `pnpm-lock.yaml`, a shared input (`story-suites.mjs` `SHARED_FILES`), and
    `tdd-check.sh` selects once from base to HEAD, so `tdd-check.sh 2` runs every suite (`node`, `contract`, `cargo`,
    `mission-shell`, `mission-ui`) for each recorded red commit, the base and scaffold runs and HEAD; a failure outside
    the D4 list in any of them (for example the cargo flake #62; there is no retry) is recorded by the reviewer for the
    operator's phase gate as usual (analysis L14).
- Phase 3 (#203 is on `main` and merged since step 0; the two Svelte swaps, the shell static guard and the standalone
  registration test landed in G8, analysis C2 = a): no scaffold. One red commit with the shell's retired-selector guard
  `test/logic/retired-selectors.test.ts` and its planted fixture `test/fixtures/retired-selectors/absence-assertion.ts`
  (`test/support/retired-names.ts` is there since G8's red), and the layering cases of
  `scripts/import-boundaries.test.mjs`. The layering cases fail at the red; the retired-selector guard (with its
  planted-fixture rejection) holds there, because G8's red already re-pointed and reworded every retired name in the
  shell tests, and is declared a regression check in `reviews/phase-3/red-P3.md` (data-model.md § Group red evidence,
  group `P3`, parent the phase-2 head). Green: the shell layering extension (D2).
- Phase 4: red commit flipping the retired-entry cases of `scripts/stylelint-exceptions.test.mjs` (run by the `node`
  story suite), stylelint grants and eslint `classOnly` overrides alike, into refusal cases (each fails at the red,
  because phase 2 left every stylelint grant and every `classOnly` override in place, D11); green removes or re-words the entries, re-words the lint messages and updates the
  READMEs and records; D10's runs recorded.
- Any D4-listed test at a phase head makes `tdd-check.sh` report `fail`; the reviewer records it, and the phase ends
  by the operator's phase gate (F3 a).

## Project Structure

### Documentation (this feature)

```text
specs/031-mission-ui-on-ocelle/
├── spec.md
├── plan.md                    # this file
├── research.md                # R1-R7: registration, tokens, --sk-* scale, evidence runner, shell, API, exceptions
├── data-model.md              # record schemas: mapping entry, token gap, listed test, listed change, group evidence
├── quickstart.md              # how to check the feature end to end
├── token-gaps.md              # D4: the token gap record and listed tests (phase 1, completed in phase 2)
├── contracts/
│   ├── registration.md        # D2: the registration rule and its guards
│   └── ocelle-mapping.md      # FR-021: the mapping record (seeded here, completed in phases 2-4)
├── reviews/                   # spec checks, squad rounds, phase reviews, load baseline, red-G<n>.md
└── tasks.md                   # /speckit-tasks
```

### Source Code (repository root)

```text
packages/mission-ui/src/elements/*/            # swaps, per-element imports, part overrides per D8, event stops (phase 2)
packages/mission-ui/src/library-sheets.ts      # empty sheets (phase 1); exports removed per group; deleted (G7)
packages/mission-ui/src/progress-sheet.ts      # empty sheet (phase 1); deleted (G6)
packages/mission-ui/src/story-support/shell-frame.ts
packages/mission-ui/src/elements/*/*.stories.ts   # library tags swapped (static guard covers them)
packages/mission-ui/src/logic/ocelle-tone.ts   # D5 mapping (new; scaffold, then G1)
packages/mission-ui/test/**                    # token import lines (phase 1); selectors, registration, surface,
                                               # theme, contrast, narrow, long-text, focus and name tests (phase 2)
packages/mission-ui/test/ocelle-registration.test.ts, test/retired-selectors.test.ts   # D2 guards (new, G1)
packages/mission-ui/test/support/ocelle-registered.ts   # D2 runtime helper (new, G1 red commit)
packages/mission-ui/test/support/retired-names.ts   # D2 retired names, the one excluded module (new, G1 red commit)
packages/mission-ui/test/fixtures/retired-selectors/absence-assertion.ts   # planted fixture (new, G1 red commit)
packages/mission-ui/test/fixtures/public-surface.base.json   # D6 fixture (new, G1 red commit)
packages/mission-ui/test/fixtures/registration/*.ts   # planted-defect fixtures (new, G1 red commit)
scripts/import-boundaries.test.mjs             # D2 lint pins (new, G1 red; layering cases added in the phase-3 red)
packages/mission-ui/custom-elements.json       # regenerated with root `pnpm manifest:generate` (each green)
packages/mission-shell/src/generated/elements.d.ts   # regenerated with the manifest (each green)
packages/mission-shell/src/ui/ConnectionBanner.svelte, RefreshButton.svelte   # G8 green (with the D5 mapping module)
packages/mission-shell/package.json, pnpm-lock.yaml   # @ocelle/elements workspace link (G8 green)
packages/mission-shell/test/shell/banners.test.ts   # G2 (Retry query, :202 and :224) and G8 red
packages/mission-shell/test/shell/{refresh,props}.test.ts   # G8 red
packages/mission-shell/test/shell/standalone-registration.test.ts   # G8 red (new, C2 a)
packages/mission-shell/test/shell/ocelle-registered.ts   # shell-local runtime helper (new, G8 red commit)
packages/mission-shell/test/logic/ocelle-registration.test.ts   # shell static guard, G8 red (new, C2 a)
packages/mission-shell/test/support/retired-names.ts   # D2 retired names, shell copy (new, G8 red commit)
packages/mission-shell/test/fixtures/registration/*   # planted static-guard fixtures (G8 red commit)
packages/mission-shell/test/logic/retired-selectors.test.ts   # shell retired-selector guard, phase 3 red (new)
packages/mission-shell/test/fixtures/retired-selectors/absence-assertion.ts   # phase 3 red commit
apps/storybook/.storybook/preview.ts           # tokens.css and theme global (phase 1)
apps/storybook/.storybook/preview-head.html    # canvas from Ocelle tokens (phase 1)
tooling/speckit/bin/story-suites.mjs           # the one flag line `BROWSER_SELECTS_SOURCE` flipped to true in
                                               # phase 1 (032's approved plan D3; tasks T008, ARCH-004)
eslint.config.mjs                              # shared @ocelle constant and no-restricted-imports (G1), R4
                                               # allowlist (G2, G6), shell layering (phase 3), exceptions incl.
                                               # classOnly overrides and message (phase 4)
gates/markdown-lint.selftest.ts                # pinned R4 lists (G2, G6)
stylelint.config.mjs                           # exception retirement (phase 4; phase 2 changes no existing entry)
eslint-rules/index.mjs                         # lint messages (phase 4)
scripts/stylelint-exceptions.test.mjs          # retired grants and classOnly overrides flipped to refusals
                                               # (phase 4 red)
packages/mission-ui/README.md, packages/mission-shell/README.md   # phase 4
```

**Structure Decision**: no new package or directory beyond test-support files, fixtures and one small logic module.
Routing: every phase's paths are TypeScript, Svelte, JSON, HTML and lint configuration, so `route.sh` routes all of
them to `implementer-ivan` (no Lit or Svelte specialist has landed).

## Phases

0. **Precondition (F1 a; fork PLAN-ARCHITECTURE-1-001 a).** The story-suite change of lane 032 (branch
   `claude/032-mission-ui-story-suite`) is on `main` and merged into this branch with the orchestrator's
   confirmation. Until then no phase starts. 032 is at the spec stage; **this interface is to be checked against 032's
   approved plan when that exists, and before phase 1 starts**. A difference goes back to the operator. What 031
   needs:
   Squad round 1 fix pass 2 corrected these pins with the operator (relayed by the orchestrator, § Squad round 1
   decisions); they were sent to 032 as pin corrections.
   - **Suite names**: `mission-ui` (new) and `mission-shell` (existing, extended).
   - **Selection and the transition on `main`**: before 031 lands, only a change under `packages/mission-ui/test/**`
     selects the `mission-ui` suite. 032 adds a committed transition flag, one tracked line in its tooling, off on
     `main`. 031's phase 1 flips it (operator-approved). Once it is on, any change under `packages/mission-ui/**` or
     `vendor/ocelle/**` selects `mission-ui`, and any change under `packages/mission-shell/**` selects mission-shell's
     `unit` project. `runnerOf` maps both test trees, so a changed test there is never uncovered. 032's approved plan
     names the flag: the one line `export const BROWSER_SELECTS_SOURCE = false;` in
     `tooling/speckit/bin/story-suites.mjs`, with no synced copy, applying to runs made after the commit that flips it
     (032's approved plan D3 and § Interface for 031; ARCH-004 resolves analysis U3, and tasks.md T008 names it). 031
     changes no other tooling line. Step 0 checks that 032's plan as merged still names that line; a moved, renamed or
     multi-line flag goes back to the operator.
   - **Test paths** (ARCH-001): 032 adds `packages/mission-ui/test/**` to `test_pathspec` (its plan D3), so the
     mission-ui support modules and fixtures are test paths and go in G1's red commit. Step 0 checks it in
     `.specify/extensions/story/story-config.yml` as merged; a difference goes back to the operator.
   - **Commands**: `mission-ui`: mission-ui's vitest `unit` and `perf` projects; `mission-shell`: svelte-check, the
     `logic` project and the browser `unit` project.
   - **Browser**: Chromium through vitest's Playwright provider, offline (no download), from the browser cache named by
     `STORY_BROWSER_CACHE`, which defaults to `PLAYWRIGHT_BROWSERS_PATH` (research § R4: a per-run directory links the
     expected build to the cached one).
   - **Errors**: an assertion failure exits 1 (red). A missing package (for example a bare `@spec-kitty` import at
     load) exits 2 with a missing-package signal; a browser that fails to start exits 2 with its cause. Neither is
     ever counted as red. Per-file results are available to the reporter (§ Evidence, `red-G<n>.md`).
   - **Gate self-tests** (O-1 decided (a), 032's D-2): when `gates/**` changes, a story suite runs the gate self-tests
     `gates/**/*.selftest.ts` (for example through `pnpm test:no-io`), so the G2 and G6 changes to
     `gates/markdown-lint.selftest.ts` are covered.
   - **Mission-shell ownership of mission-ui changes (assumption, to be checked against 032's approved plan)**: lane
     032 keeps the `mission-shell` story suite owning `packages/mission-ui/**` and `vendor/ocelle/**` (032 is asked to
     confirm in its pin), so with the transition flag on, every mission-ui change also runs mission-shell's browser
     `unit` project. A difference goes back to the operator.
   - **Separate dependency, not part of 032** (O-2 decided (a)): issue #203 (mission-shell resolves svelte 5.57.1,
     vite-plugin-svelte 5.60.2; mission-shell's browser `unit` project cannot start) lands on `main` and is merged into
     this branch before phase 1 starts. The orchestrator runs it as lane 033 (branch `claude/033-svelte-align`). 031
     does not fix it.
1. **Phase 1: Load** (FR-001 to FR-003 import lines, FR-004; runner-setup exemption). Remove the 17
   `@spec-kitty/elements` imports and the 10 `@spec-kitty/styles` imports from `src`, keeping the sheet exports as
   empty sheets (D12; no rendering logic changes); switch the 120 token imports and `preview.ts` to `tokens.css`, drop
   `preview.ts:7`, add the theme global (D2), paint `preview-head.html` from Ocelle tokens (D3); point the two manifest
   tests at `@ocelle/elements/custom-elements.json`; regenerate with root `pnpm manifest:generate`. Record the load
   baseline and seed `token-gaps.md` with the 55 names.
   - **Transition-flag task** (operator-approved, fix pass 2): flip 032's transition flag,
     `export const BROWSER_SELECTS_SOURCE = false;` → `true` in `tooling/speckit/bin/story-suites.mjs` (checked at step
     0), in the phase-1 commit that makes the suite load. Prerequisite: step 0. Modifies only that one line. The
     implement role's scope check already admits the path (`scope-check.sh` gives the role `*`), so no admission is
     needed (ARCH-004).
2. **Phase 2: mission-ui swaps and the shell swaps** (FR-006 to FR-009, FR-011 to FR-019 for mission-ui; FR-010 in
   G8). Scaffold, then one red/green pair
   per group, in this order. Each green regenerates the manifest and typings when a manifest input changed; it
   deletes no eslint `classOnly` override, even when it removes the last use of its classes (they go in phase 4, D11):
   - G1 registration and retired-selector guards with their planted defects, `no-restricted-imports` (D2), widened
     event audits (D6), tone mapping and the notice host-role mapping (D5), Studio-owned focus rules (D9); leaf swaps
     `ocelle-notice`, `ocelle-metric` (`layout="row"`), `ocelle-status-indicator` (text beside the dot, D7),
     `ocelle-form-input` (visually hidden search label kept, D8);
   - G2 `ocelle-button` and `ocelle-pill-tag` everywhere, E-29 pill (D7), the icon-only name test and the focus walk
     (D9), the Retry queries in `packages/mission-shell/test/shell/banners.test.ts:202` and `:224` re-pointed to the
     Retry `ocelle-button` (the `:202` negative case paired with a positive control), the R4 allowlist and
     `gates/markdown-lint.selftest.ts` for the artifact screen's buttons, notices and pill (D11, security-lens review);
   - G3 `ocelle-page-header`, `ocelle-section-header`, `ocelle-card`; contrast (D9);
   - G4 `ocelle-context-sidebar` (landmark change, D13), `ocelle-personal-rail`, `shell-frame.ts`; shell frame at
     390 px; contrast (D9);
   - G5 `ocelle-action-row` (shell tree leaves, nav item, projects, missions, board) with the per-use slot mapping, the
     static rows in Studio markup (#202), the moved retry button; projects and WP screen at 390 px; action-row long
     text (D9);
   - G6 #11: `ocelle-facts`/`ocelle-fact`, `ocelle-empty-state`, `ocelle-progress` (deletes `progress-sheet.ts`),
     `ocelle-data-table`, `ocelle-event-timeline`/`ocelle-timeline-event`; WP facts long text; the R4 allowlist and
     self-test for the artifact screen's facts, empty state and progress (D11, security-lens review);
   - G7 #12: `ocelle-segmented-choice` in `sk-filter-toggle-group`, `ocelle-workflow-board`, `ocelle-workflow-lane`
     with the D13 listed changes and red tests pinning Ocelle's model; the two breadcrumb trails keep their markup
     (#201) and drop `breadcrumbsSheet`; `library-sheets.ts` deleted; lane contrast (D9);
   - G8 (ARCH-003 a, analysis C2 = a) mission-shell: red re-points `banners.test.ts` (registered `ocelle-notice`,
     mapped tone, host role per D5 instead of `announce`, default-slot text instead of `message`), `refresh.test.ts`
     (`ocelle-button`, `quiet`, `compact`) and `props.test.ts:189` to the Ocelle tags, rewording every
     `sk-notice`/`sk-button` name in those files (U6), and adds the shell static guard
     `test/logic/ocelle-registration.test.ts` (with `test/support/retired-names.ts` and its planted fixtures) and
     `test/shell/standalone-registration.test.ts` (PLAN-SVELTE-1-003, with the shell-local helper
     `test/shell/ocelle-registered.ts`; it imports only the two `.svelte` components and the helper, neither
     `test/shell/helpers.ts` nor anything that reaches `@moes-media/mission-ui`, asserts
     `customElements.get('sk-mission-shell') === undefined` before and after mounting, then registration and the D5
     observable), both failing at the red; green adds the `@ocelle/elements` workspace link
     (`packages/mission-shell/package.json`, `pnpm-lock.yaml`), renders `ocelle-notice` and `ocelle-button` in
     `ConnectionBanner.svelte` and `RefreshButton.svelte` with per-element imports, and adds the render-time tone and
     host-role mapping with the PRESENTATION table byte-identical (D5);
   - then `token-gaps.md` completed.
3. **Phase 3: mission-shell retired-selector guard and layering** (the shell's retired-selector guard, SC-008, and
   the layering lint of `contracts/registration.md` rule 4; US4; FR-010's swaps and FR-013's shell proofs landed in
   G8, ARCH-003 a, analysis C2 = a). #203 is already on `main` and merged into this branch (step 0 precondition, O-2
   decided (a)). No scaffold. One red commit (the retired-selector guard's planted fixture included, ARCH-001), then
   green: the shell layering lint (D2), with its red in the layering cases of `scripts/import-boundaries.test.mjs`;
   and the logic-project retired-selector guard `test/logic/retired-selectors.test.ts`, which holds at the red (G8's
   red reworded every retired name in the shell tests) and is declared a regression check in
   `reviews/phase-3/red-P3.md`.
4. **Phase 4: records, exceptions, docs, bundle evidence** (FR-016, FR-020 to FR-023, D10, D11, D12). Red: the
   retired-entry cases of `scripts/stylelint-exceptions.test.mjs` (stylelint grants and eslint `classOnly`
   overrides) flipped to refusals. Green: retire, re-word or keep
   the remaining entries of research § R7 (kept grants name a live selector), re-word the lint messages, update the
   READMEs, finish the mapping record, record D10's runs.

## Open questions for the operator

- **O-1 (closed, decided (a), operator relayed by the orchestrator at squad round 1 fix pass 2):** the R4 self-test
  `gates/markdown-lint.selftest.ts` was run by no story suite. Lane 032 makes a story suite run the gate self-tests
  (`gates/**/*.selftest.ts`, for example through `pnpm test:no-io`) when `gates/**` changes (032's D-2); added to the
  step-0 interface.
- **O-2 (closed, decided (a), operator relayed by the orchestrator at squad round 1 fix pass 3):** #203 lands on
  `main` before 031's phase 1, as lane 033 (branch `claude/033-svelte-align`); moved to the step-0 precondition, with
  032's `mission-shell` suite ownership of `packages/mission-ui/**` and `vendor/ocelle/**` added to the step-0
  interface as an assumption to be checked against 032's approved plan. The question as asked: G2
  re-points the Retry queries in `packages/mission-shell/test/shell/banners.test.ts:202` and `:224`. Once the
  transition flag is on, that change selects mission-shell's browser `unit` project, which cannot start until #203
  lands (exit 2), so phase 2's `tdd-check.sh` run would be unusable if #203 is only required before phase 3. Options
  for the operator: (a) #203 must also land before phase 2 (it then gates phase 2 instead of phase 3); (b) move the
  `banners.test.ts` re-point to phase 3 and accept that phase 2 changes no mission-shell file (the two Retry cases
  fail on the swapped button until phase 3, which the reviewer records; mission-shell is not selected in phase 2 only
  if 032's selection does not select it through `packages/mission-ui/**`); (c) another route the operator names.

## Complexity Tracking

| Item | Why needed | Simpler alternative rejected because |
|---|---|---|
| Phase 1 runner-setup exemption | 121 of 183 `unit` and 6 of 9 `perf` files cannot load before the imports go and the suite exits 2 (R4); phase 1 changes no assertion, so it has none that could fail first. | Starting with swaps: their red commits would fail on import (exit 2), which the flow never counts as red. |
| Storybook preview changes inside the phase-1 exemption (analysis C1 = a) | The theme global (dark default) and the canvas painted from Ocelle tokens replace a canvas that no longer resolves once `--sk-*` tokens are gone, and let every story be reviewed in both themes (forks PLAN-VISUAL-1-001/-002 a). No test in this mission can fail first for them: Storybook's only harness is the dormant `visual` gate (#17). Operator-approved: judged with the `visual` lens; sunset: the exception lasts until #17's visual harness pins the preview (analysis U4); `tdd-exempt.md` names them and that end condition. | Moving them to a later phase with a red test (for example a test of the exported decorator and the paint rule): the operator chose to keep them in phase 1 as an exception (C1 a). |
| One large phase 2 (F2 a) | `tdd-check.sh` needs the whole suite green at a phase head; that is only true once every group is swapped. | One phase per group (F2 b): every intermediate head red, each needing an operator acceptance. |
| Per-group red evidence files | `red.sh` records one `phase` red, and earlier failures make any red exit 1; a test already failing before a red counts only when its first failing assertion at the red differs from the one at the red commit's parent (analysis I7 = a, corrected by I8 and ARCH-005: `load-baseline.md` is not the comparison point from G2 on, because the intermediate heads are red). Phase 3 writes the same record (`red-P3.md`). | Trusting the last recorded red alone: seven groups' reds unchecked, and the one checked could pass on earlier failures. |
| Prerequisite suite change (F1 a) | Without a suite that runs mission-ui's vitest, the flow cannot verify any red or green of this mission. | Hand-run logs (F1 b): evidence not re-run by `tdd-check.sh`; folding it in (F1 c): wrong class. |
| Two recorded gaps (#201, #202) | Ocelle at `ca11119` has no activatable or inert non-link crumb and no static action row. | A literal swap: loses keyboard stops, adds controls inside controls (FR-017, FR-019). |
| Listed failures in other missions until #9 (F3 a with F1 a) | `story-suites.mjs:38-42`: shared inputs select every suite, and once the transition flag is on, `packages/mission-ui/**` and `vendor/ocelle/**` select `mission-ui` (step 0), so after 031 lands every phase of another mission that touches a shared input, mission-ui, mission-shell or `vendor/ocelle` sees the D4-listed tests fail until #9. **Judging rule**: such a phase's reviewer checks that the failing set equals the listed set in `token-gaps.md` at a named commit (no more, no other test); if so the failures are not that phase's, and the phase ends by operator acceptance; any other failure blocks as usual. Recorded in the `token-gaps.md` hand-off. | Scoping the cost to 031: false, the suites are shared. |

| Fork | Decision |
|---|---|
| F1 evidence runner | Decided 2026-12-30 by the operator (relayed by the orchestrator): (a). A separate governance-security prerequisite (#69 widened, lane 032, branch `claude/032-mission-ui-story-suite`) adds the `mission-ui` story suite and mission-shell's `unit` project; it lands on `main` first and this branch merges `main` once the orchestrator confirms. 031 touches no tooling except the one transition-flag line it flips in phase 1 (operator decision, fix pass 2). Interface pinned in § Phases step 0 (squad round 1, PLAN-ARCHITECTURE-1-001 a). |
| F2 phase shape | Decided 2026-12-30 by the operator (relayed): (a). Four phases: P1 load (runner-setup exemption, load baseline recorded), P2 all mission-ui swaps with a red/green pair per group G1-G7, P3 mission-shell, P4 records, exceptions, manifest, READMEs and bundle evidence. Amended 2026-12-30 by the operator's ARCH-003 (a) on execution receipt 1: the two Svelte swaps, the mission-shell workspace link and their test updates are P2's last group G8; P3 keeps the shell guards, the standalone registration test and the shell layering lint. Amended 2026-12-30 by the operator's C2 (a) on the sixth analysis pass (relayed): the shell static guard and the standalone registration test move into G8's red; P3 keeps the shell retired-selector guard and the shell layering lint. |
| F3 sequencing with #9 | Decided 2026-12-30 by the operator (relayed): (a). Accepted as Q2 and SPEC-1-04 decided; listed token tests go to #9, and P2 and P3 end by operator acceptance where only listed tests remain. #9 is the next mission. The effect on other missions and its judging rule are in the table above. |
