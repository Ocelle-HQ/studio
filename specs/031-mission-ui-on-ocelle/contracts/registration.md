# Contract: registering `ocelle-*` elements (D2, FR-013, FR-014)

## Rule

1. A source module that renders `<ocelle-x …>` in a template imports `@ocelle/elements/ocelle-x.js` as a side-effect
   import in the same file. This holds for Lit modules under `packages/mission-ui/src` (elements, parts, stories,
   `story-support/`) and for Svelte components under `packages/mission-shell/src`.
2. A module imports an `ocelle-*` entry only for a tag it renders. Child elements that Ocelle documents as part of a
   parent (`ocelle-fact` in `ocelle-facts`, `ocelle-segment` in `ocelle-segmented-choice`, `ocelle-timeline-event`
   in `ocelle-event-timeline`, `ocelle-workflow-lane` in `ocelle-workflow-board`) are imported by the module that
   writes the child tag.
3. No module imports the root `@ocelle/elements` (every element) or `@ocelle/elements/browser.js`.
4. A package that renders an `ocelle-*` tag declares `@ocelle/elements` in its own `package.json`
   (`workspace:*`). mission-ui already does; mission-shell gains it (G8's green, with its two Svelte swaps).
   mission-shell's `core/`, `controller/` and `intents/` never import `@ocelle/elements` or any of its entries (Node logic layering).
5. `packages/mission-ui/src/index.ts` registers Studio elements only, as today.
6. Storybook's `preview.ts` imports `@ocelle/tokens/tokens.css` and the mission-ui manifest, and no element. It adds a
   `theme` global (toolbar, default dark) whose decorator sets `data-theme` on the document from the global; it adds
   no story. `preview-head.html` paints the canvas from Ocelle tokens (`--ocelle-color-canvas`, `--ocelle-color-ink`,
   `--ocelle-font-sans`) and defines no `--sk-*`.

Ocelle's `define` skips a tag that is already defined, so the same entry imported by several modules registers once.

## Guards and what each proves

- **Static guard: the only per-module proof of rules 1-3 (FR-013).** `packages/mission-ui/test/ocelle-registration.test.ts`
  (browser `unit` project, run by the `mission-ui` story suite) and its mission-shell twin
  `packages/mission-shell/test/logic/ocelle-registration.test.ts` (Node `logic` project, run by the active
  mission-shell gate in CI). For every source file (mission-ui `src/**/*.ts`, stories and `story-support/` included;
  mission-shell `src/**/*.svelte` and `src/**/*.ts`), the set of `ocelle-*` tags opened in its templates equals the set of
  `@ocelle/elements/ocelle-*.js` entries it imports; it also fails on a root or `browser.js` import, and on any
  retired Spec Kitty library tag (`<sk-button`, `<sk-notice`, … the 12 of spec US2 scenario 1) or retired class
  prefix (the 10: the 9 families plus `sk-pill-tag`, which is also a tag, so a class use such as `button.sk-pill-tag`
  or `class="sk-pill-tag"` is caught). Studio `sk-*` element tags are excluded by an explicit list, and the `sk-breadcrumbs*` classes in
  the two files of gap #201 by a second list. Tags are found by `<ocelle-[a-z-]+` in the raw source; comments and
  strings that are not templates are excluded by an explicit allow-list kept in the test (empty at the start).
  Anti-vacuity: it asserts a minimum number of files read and the presence of named known files (for example
  `elements/sk-mission-shell/shell-parts.ts`, `ui/ConnectionBanner.svelte`), and it rejects one planted-defect fixture
  per rule (`test/fixtures/registration/`: a tag rendered without its import, an import without a use, a root import, a
  retired tag; the planted retired tag is a G1 tag, so the guard rejects it from G1 on). Its retired-name check uses
  the names of the groups swapped so far (`retiredThrough(<group>)`, § Retired names), advanced by each group's red;
  at the phase-2 head it uses `retiredThrough('G7')`, every retired name.
- **Retired names, one module.** The 12 retired tags and 10 retired class prefixes (the 9 families of spec US2
  scenario 1 plus `sk-pill-tag`; the mapping record still counts 12 elements and 9 families) are exported only by
  `packages/mission-ui/test/support/retired-names.ts` and its mission-shell copy
  `packages/mission-shell/test/support/retired-names.ts`. The static guard, the retired-selector guard and both runtime
  helpers import them from there and write no retired name literally. The module groups them by the phase-2 group
  that swaps them (analysis U5): G1 `sk-notice`, `sk-metric`, `sk-status-indicator`, `sk-form-input`; G2 `sk-button`
  and `sk-pill-tag` (tag and class prefix); G3 `sk-page-header`, `sk-section-header`, `sk-card`; G4
  `sk-context-sidebar`, `sk-personal-rail`; G5 `sk-action-row`; G6 the prefixes `sk-facts`, `sk-empty-state`,
  `sk-progress`, `sk-data-table`, `sk-event-timeline`; G7 the prefixes `sk-segmented-choice`, `sk-workflow-board`,
  `sk-workflow-lane`, plus `sk-breadcrumbs`. No group swaps `sk-breadcrumbs`: gap #201 keeps both trails, so the
  prefix is placed in G7 only so that it enters the checks last, and from then on only the #201 allowances apply to
  it; G7 makes no breadcrumb swap (analysis L10). `retiredThrough(group)` returns the tags and prefixes of that group and every
  earlier one; `retiredThrough('G7')` is all 12 tags and 10 prefixes. A mission-ui guard or helper call checks the
  names of the groups swapped so far, so a check of a later group's name never fails before that group's green; each
  group's red advances every existing check to its own group. The advanced static guard and helper calls fail at the
  red, because the group's names still render, and pass at its green; the advanced retired-selector guard already
  holds at the red, because that red re-points the group's selectors, and is declared a regression check in
  `red-G<n>.md`. The same holds for the retired-selector guard G1's red adds at `G1`: that red re-points every G1
  selector, so the guard passes at G1's red and is declared a regression check in `red-G1.md` (analysis L11). An
  updated helper call that already fails at the red commit's parent (the previous group's green) counts among the
  failing tests of `red-G<n>.md` only when its first failing assertion at the red differs from its first failing
  assertion at the parent (data-model.md § Group red evidence, analysis I7 = a as corrected by I8 and ARCH-005). At the
  phase-2 head every check uses `retiredThrough('G7')`. The mission-shell static guard and helper (added in G8's red,
  after G7) and retired-selector guard (phase 3) always use the full set.
- **Retired-selector guard (spec US2 scenario 1, SC-008).** `packages/mission-ui/test/retired-selectors.test.ts` and
  `packages/mission-shell/test/logic/retired-selectors.test.ts` read every `*.ts` file under their package's `test/`
  directory (raw source through `import.meta.glob`; JSON and `.svelte` fixtures are not read) and fail on any retired
  library tag or class selector, so an absence assertion on a retired tag cannot pass vacuously; each such assertion is
  re-pointed to the Ocelle tag with the same meaning. Excluded by name, and nothing else: `test/support/retired-names.ts`,
  `test/fixtures/registration/retired-tag.ts` (mission-ui; the shell's retired-tag fixture is a `.svelte` file) and
  `test/fixtures/retired-selectors/absence-assertion.ts` (the guard's own planted fixture, which it reads explicitly and
  must reject). Its retired-name check is scoped like the static guard's (`retiredThrough(<group>)`, advanced by each
  group's red; the planted absence assertion names a G1 tag). The #201 list allows only the `sk-breadcrumbs*` family, only in `sk-work-package-screen.a11y.test.ts`,
  `sk-work-package-screen.events-4.test.ts` and `sk-pipeline-screen.test.ts`. An excluded path that matches no file
  fails the guard, and it asserts a minimum number of files read.
- **Runtime helper: registration only (FR-014).** `packages/mission-ui/test/support/ocelle-registered.ts` takes a
  rendered element, the expected `ocelle-*` tag set of its view state and the group whose swaps the call covers
  (its retired names are `retiredThrough(<group>)`); it fails, naming the tag, when the expected set is empty, when
  the set found under that element, in its light tree and every shadow tree below it (nested Studio elements' shadow
  trees included, analysis L12), differs from it, when a found tag's `customElements.get(tag)` is
  undefined, or when a retired library tag or class of `retiredThrough(<group>)` is present. Because every mission-ui
  test loads `src/index.ts`, it proves that the tag is registered, not which module registered it (that is the static
  guard's job). Each Studio element's view-state test calls it once per state, from the first group whose swap renders
  an `ocelle-*` tag in that state (a state that renders none yet has no call, because an empty expected set fails).
  - **#201 allowance** (fork PLAN-A11Y-1-004 a, analysis I5 = a), the same as the static and retired-selector guards':
    a class with the `sk-breadcrumbs` prefix is not reported when its element is the breadcrumb trail's `nav`
    (`nav.sk-breadcrumbs`, named by the breadcrumb label) or a descendant of it, and that `nav` is in the shadow root
    of `sk-work-package-screen` (`header-parts.ts`) or `sk-pipeline-screen` (`pipeline-parts.ts`), whichever element
    the helper was called on (the shell renders both screens). Nothing else is allowed: an `sk-breadcrumbs*` class
    anywhere else, or any other retired tag or class inside the trail (the WP crumb is an `ocelle-button` from G2),
    still fails.
  - **Mid-phase expected sets** (analysis U5, L12): a later group's green adds `ocelle-*` tags to states an earlier
    group already checks, so each group's red updates the expected set, and advances the group, of every existing
    helper call whose rendered subtree, nested Studio elements' shadow trees included, gains or loses an `ocelle-*` tag
    through that green. A call on an ancestor (the shell, a screen hosting nested Studio elements) is updated when a
    nested element's shadow tree changes, even if the swapped tag renders only there. Those updated calls fail at that
    red and are listed in `red-G<n>.md` among the group's tests (a call already failing at the red commit's parent
    counts only when its first failing assertion at the red differs from the one at the parent, analysis I8,
    ARCH-005); no green edits a test. At the phase-2 head every
    call passes `G7`, and `reviews/phase-2/helper-coverage.md` (T050) checks it.
- **Shell standalone test (US4).** `packages/mission-shell/test/shell/standalone-registration.test.ts` imports only
  `ConnectionBanner.svelte`, `RefreshButton.svelte` and the shell-local helper
  `packages/mission-shell/test/shell/ocelle-registered.ts` (never `test/shell/helpers.ts`, never anything that reaches
  `@moes-media/mission-ui`), asserts `customElements.get('sk-mission-shell') === undefined` before and after mounting,
  then asserts that the rendered `ocelle-notice` and `ocelle-button` are registered and the D5 announcement observable.
- **When the shell proofs land (analysis C2 = a).** The shell's full-shell tests (`banners`, `refresh`, `props`) mount
  `MissionShell.svelte`, which imports `@moes-media/mission-ui` (`MissionShell.svelte:5`), so mission-ui's elements
  register `ocelle-notice` and `ocelle-button` for them whatever the shell's components import; they cannot prove
  rules 1 and 4 for mission-shell. The shell static guard and the shell standalone test are those proofs, so they are
  added, with `test/support/retired-names.ts`, the planted registration fixtures and `test/shell/ocelle-registered.ts`,
  in G8's red, before G8's green adds the workspace link and the per-element imports: at the red the static guard fails
  on the `sk-notice` and `sk-button` the two components render, and the standalone test fails because nothing
  registers the two `ocelle-*` tags without mission-ui; G8's green turns both green. The shell retired-selector guard
  is added in phase 3's red, where it holds (G8's red reworded every retired name in the shell tests) and is a
  regression check; phase 3's failing tests are the layering cases.
- **Lint (active in CI).** `eslint.config.mjs` `no-restricted-imports` refuses `@ocelle/elements` and
  `@ocelle/elements/browser.js` across `packages/*/src` (rule 3, G1), and the shell layering block refuses
  `@ocelle/elements` and `@ocelle/elements/*` in `core/`, `controller/` and `intents/` (rule 4, phase 3). Because the
  last matching flat-config block replaces `no-restricted-imports` options, the two paths live in one shared constant
  spread into every `no-restricted-imports` block that matches files under `packages/*/src` (the elements block, the
  shell boundary block and the shell layering block), plus one block for `packages/*/src/**` carrying only the
  constant, placed before those three; so no file loses its existing patterns (story-support for elements,
  `SHELL_BOUNDARY_PATTERNS`, the layering paths) and every file gets the `@ocelle` paths (ARCH-002).
  `scripts/import-boundaries.test.mjs` pins it with ESLint `lintText`: the root and `browser.js` imports refused in an
  element file, a shell `ui` file, a shell `core/` file and a plain source file; an element importing story-support
  and a shell file importing the fixture adapter still refused; a per-element entry allowed outside the shell's
  `core/`, `controller/` and `intents/`, and refused inside them from phase 3.

## What a consumer can rely on

Importing a Studio element (or `@moes-media/mission-ui`) registers every `ocelle-*` element that Studio element
renders, and nothing else. Hosts load `@ocelle/tokens/tokens.css` themselves (#15); mission-ui does not load tokens.
