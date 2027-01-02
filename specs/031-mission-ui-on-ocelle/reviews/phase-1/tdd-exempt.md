---
kind: runner-setup
reason: Before phase 1, 121 of 183 mission-ui unit files and 6 of 9 perf files fail to load on a bare @spec-kitty import and the suite exits 2 (62 unit files with 919 tests and 3 perf files load and pass, research R4), so no test can fail first by assertion. Phase 1 changes only import lines, the sheet construction lines of the two sheet modules library-sheets.ts and progress-sheet.ts (D12), the regenerated manifest and typings, the one transition-flag line of lane 032's tooling (BROWSER_SELECTS_SOURCE in tooling/speckit/bin/story-suites.mjs, operator-approved), and the Storybook preview (preview.ts, preview-head.html). The preview changes are named as they are, not as import fallout: preview.ts swaps its token import to @ocelle/tokens/tokens.css, drops its @spec-kitty/elements import and adds a new theme toolbar global (values light and dark, default dark) with a decorator that sets data-theme on the document; preview-head.html paints html and body from Ocelle tokens and its data-theme script defaults to dark. These preview changes are new Storybook behaviour that no test in this mission pins; they are carried in this phase as an operator-approved exception (analysis C1 = a, 2026-12-30, plan Evidence phase 1): the reviewer judges them with the visual lens, and the exception lasts until the visual harness of #17 pins the preview (its end condition, analysis U4). The reviewer checks that no assertion and no rendering logic of mission-ui or mission-shell changes in this phase.
---

# Phase 1: TDD exemption (runner-setup)

Phase 1 makes the mission-ui suite load. Before it, a bare `@spec-kitty/*` import stops 121 of the 183 mission-ui
`unit` files and 6 of the 9 `perf` files at load, and the suite exits 2, which the flow never counts as red. A red
commit for this phase would therefore fail on import, not on an assertion (plan § Complexity Tracking).

What phase 1 changes:

- import lines: the 17 side-effect `@spec-kitty/elements` imports under `packages/mission-ui/src`, the 120
  `@spec-kitty/tokens` imports under `packages/mission-ui/test` (now `@ocelle/tokens/tokens.css`) and the two manifest
  imports of `test/wp-part-selectors.test.ts` and `test/drift-part-selectors.test.ts` (now
  `@ocelle/elements/custom-elements.json`; their assertions are judged in phase 2);
- the sheet construction lines of `packages/mission-ui/src/library-sheets.ts` and
  `packages/mission-ui/src/progress-sheet.ts`: every exported sheet is an empty `new CSSStyleSheet()`, every export
  name kept (D12);
- the regenerated `packages/mission-ui/custom-elements.json` and `packages/mission-shell/src/generated/elements.d.ts`,
  if `pnpm manifest:generate` changes them;
- the one transition-flag line `export const BROWSER_SELECTS_SOURCE = true;` in `tooling/speckit/bin/story-suites.mjs`
  (T008, operator-approved);
- the Storybook preview, `apps/storybook/.storybook/preview.ts` and `preview-head.html`.

**Operator-approved exception (analysis C1 = a, 2026-12-30).** The preview changes are new Storybook behaviour, not
import fallout: `preview.ts` adds a `theme` toolbar global (values `light` and `dark`, default `dark`) whose decorator
sets `data-theme` on the document, and `preview-head.html` paints `html, body` from Ocelle tokens
(`--ocelle-color-canvas`, `--ocelle-color-ink`, `--ocelle-font-sans`) and defaults its `data-theme` script to `dark`.
No test in this mission pins them (Storybook's only harness is the dormant `visual` gate). The reviewer judges them
with the `visual` lens. End condition: the exception lasts until #17's visual harness pins the preview (analysis U4).

**What the reviewer checks**: no assertion and no rendering logic of mission-ui or mission-shell changes in this
phase. The failures left at the phase head are recorded in `load-baseline.md`, the baseline phase 2 turns green.
