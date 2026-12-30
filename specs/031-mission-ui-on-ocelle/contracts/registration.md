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
   (`workspace:*`). mission-ui already does; mission-shell gains it.
5. `packages/mission-ui/src/index.ts` registers Studio elements only, as today.
6. Storybook's `preview.ts` imports `@ocelle/tokens/tokens.css` and the mission-ui manifest, and no element.

Ocelle's `define` skips a tag that is already defined, so the same entry imported by several modules registers once.

## Guards

- **Static guard** (`packages/mission-ui/test/ocelle-registration.test.ts`; mission-shell twin
  `packages/mission-shell/test/ocelle-registration.test.ts`): for every source file, the set of `ocelle-*` tags
  opened in its templates equals the set of `@ocelle/elements/ocelle-*.js` entries it imports; it also fails on a
  root or `browser.js` import. Tags are found by `<ocelle-[a-z-]+` in the raw source; comments and strings that are not
  templates are excluded by an explicit allow-list kept in the test (empty at the start).
- **Runtime guard** (`packages/mission-ui/test/support/ocelle-registered.ts`): walks a rendered element's light and
  shadow trees and fails, naming the tag, for any `ocelle-*` element whose `customElements.get(tag)` is undefined.
  Each Studio element's view-state test calls it once per state; the shell tests call it for `ConnectionBanner` and
  `RefreshButton` mounted without mission-ui.

## What a consumer can rely on

Importing a Studio element (or `@moes-media/mission-ui`) registers every `ocelle-*` element that Studio element
renders, and nothing else. Hosts load `@ocelle/tokens/tokens.css` themselves (#15); mission-ui does not load tokens.
