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
   (`workspace:*`). mission-ui already does; mission-shell gains it. mission-shell's `core/`, `controller/` and
   `intents/` never import `@ocelle/elements` or any of its entries (Node logic layering).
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
  retired tag).
- **Retired names, one module.** The 12 retired tags and 10 retired class prefixes (the 9 families of spec US2
  scenario 1 plus `sk-pill-tag`; the mapping record still counts 12 elements and 9 families) are exported only by
  `packages/mission-ui/test/support/retired-names.ts` and its mission-shell copy
  `packages/mission-shell/test/support/retired-names.ts`. The static guard, the retired-selector guard and both runtime
  helpers import them from there and write no retired name literally.
- **Retired-selector guard (spec US2 scenario 1, SC-008).** `packages/mission-ui/test/retired-selectors.test.ts` and
  `packages/mission-shell/test/logic/retired-selectors.test.ts` read every `*.ts` file under their package's `test/`
  directory (raw source through `import.meta.glob`; JSON and `.svelte` fixtures are not read) and fail on any retired
  library tag or class selector, so an absence assertion on a retired tag cannot pass vacuously; each such assertion is
  re-pointed to the Ocelle tag with the same meaning. Excluded by name, and nothing else: `test/support/retired-names.ts`,
  `test/fixtures/registration/retired-tag.ts` (mission-ui; the shell's retired-tag fixture is a `.svelte` file) and
  `test/fixtures/retired-selectors/absence-assertion.ts` (the guard's own planted fixture, which it reads explicitly and
  must reject). The #201 list allows only the `sk-breadcrumbs*` family, only in `sk-work-package-screen.a11y.test.ts`,
  `sk-work-package-screen.events-4.test.ts` and `sk-pipeline-screen.test.ts`. An excluded path that matches no file
  fails the guard, and it asserts a minimum number of files read.
- **Runtime helper: registration only (FR-014).** `packages/mission-ui/test/support/ocelle-registered.ts` takes a
  rendered element and the expected `ocelle-*` tag set of its view state; it fails, naming the tag, when the expected
  set is empty, when the set found in the light and shadow trees differs from it, when a found tag's
  `customElements.get(tag)` is undefined, or when a retired library tag or class is present. Because every mission-ui
  test loads `src/index.ts`, it proves that the tag is registered, not which module registered it (that is the static
  guard's job). Each Studio element's view-state test calls it once per state.
- **Shell standalone test (US4).** `packages/mission-shell/test/shell/standalone-registration.test.ts` imports only
  `ConnectionBanner.svelte`, `RefreshButton.svelte` and the shell-local helper
  `packages/mission-shell/test/shell/ocelle-registered.ts` (never `test/shell/helpers.ts`, never anything that reaches
  `@moes-media/mission-ui`), asserts `customElements.get('sk-mission-shell') === undefined` before and after mounting,
  then asserts that the rendered `ocelle-notice` and `ocelle-button` are registered and the D5 announcement observable.
- **Lint (active in CI).** `eslint.config.mjs` `no-restricted-imports` refuses `@ocelle/elements` and
  `@ocelle/elements/browser.js` across `packages/*/src` (rule 3), and the shell layering block refuses
  `@ocelle/elements` and `@ocelle/elements/*` in `core/`, `controller/` and `intents/` (rule 4).

## What a consumer can rely on

Importing a Studio element (or `@moes-media/mission-ui`) registers every `ocelle-*` element that Studio element
renders, and nothing else. Hosts load `@ocelle/tokens/tokens.css` themselves (#15); mission-ui does not load tokens.
