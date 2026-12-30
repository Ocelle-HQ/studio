# Research: mission-ui on Ocelle (031)

Facts were read on branch `claude/031-ocelle-base` at 3486d80, with the workspace installed from the lockfile
(`pnpm install --frozen-lockfile`, no lockfile change). Paths are repository-relative. The Ocelle reference is the
vendored build at `ca11119` (`vendor/ocelle/VENDOR.json`); upstream `Ocelle-HQ/ocelle-components` was not reachable
from this session.

## R1. How Ocelle elements register

- `vendor/ocelle/elements/package.json` `exports`: `"."` → `dist/index.js` (imports every element module, so it
  defines all of them); one entry per element named with the tag, `@ocelle/elements/ocelle-<name>.js` (about 57);
  `./browser.js` (a prebuilt bundle); `./custom-elements.json`.
- Every element module ends with `define("ocelle-<name>", Class)` (`dist/define.js`): it skips a tag that is already
  defined and never throws. `define` itself is not exported. Importing a per-element entry is therefore the only
  supported way to register exactly one element.
- Workspace resolution is pnpm workspace links only (`pnpm-workspace.yaml` lists `vendor/ocelle/*`); there are no
  tsconfig `paths` and no Vite aliases. `packages/mission-ui` and `apps/storybook` already declare
  `@ocelle/elements|styles|tokens: workspace:*`; `packages/mission-shell` declares only `@moes-media/mission-ui`.

**Decision (D2):** each module that renders an `ocelle-*` tag imports that tag's per-element entry, as a side-effect
import in the same file. See `contracts/registration.md`.

**Alternatives rejected:**
- `import '@ocelle/elements'` (all 57 elements): the same pattern as the removed `@spec-kitty/elements` import. It
  hides a missing registration (FR-013, the edge case "a tag is rendered but not registered") and ships every element.
- One registry module per package (`src/ocelle.ts`) imported by the entry point: one place to read, but it is not tied
  to the file that renders the tag. A removed use leaves a stale import, a new use can rely on another file's import,
  and a test that imports one element module does not get the registration unless it imports the registry too.

## R2. Token loading

- `@ocelle/tokens` `"."` is `dist/index.js`, JavaScript only (`tokenNames`, `tokens`, `cssName()`); importing it loads
  no CSS. The CSS is the `./tokens.css` entry. Fonts are `./fonts/*` (host loading is #15).
- `vendor/ocelle` defines no `--sk-*` custom property (0 matches); it defines 130 `--ocelle-*` names.
- Themes come from `tokens.css`: `:root` is light; `@media (prefers-color-scheme: dark)` applies dark unless
  `data-theme="light"`; `:root[data-theme="dark"]` forces dark.
- Today's test pattern is `import '@spec-kitty/tokens';` then `import '../src/index.js';`
  (`packages/mission-ui/test/sk-drift-screen.states.test.ts:8-9`, the harness at
  `test/support/missions-screen-harness.ts:4-5`).

**Decision (D3):** the 120 test-tree imports and `apps/storybook/.storybook/preview.ts:5` become
`import '@ocelle/tokens/tokens.css';`. Q2's "switch to `@ocelle/tokens`" names the package; its CSS entry is what
loads token values. A bare `import '@ocelle/tokens'` would load nothing and make every test pass or fail for the
wrong reason.

## R3. The `--sk-*` values after the switch (FR-020)

- Project CSS in `packages/mission-ui/src` and `packages/mission-shell/src` holds 734 `var(--sk-…)` uses of 55
  distinct `--sk-*` names. None is defined by Ocelle, and `@spec-kitty/tokens` is gone, so every one resolves to its
  fallback, or the declaration is invalid at computed-value time (spacing, colours and type that project CSS sets fall
  back to initial values). This was already true on `main` since #8 (nothing loads there at all); this mission makes
  it visible because the code loads again.
- 52 of 193 mission-ui test files call `getComputedStyle` (372 calls). 17 files mention `--sk-`; 13 of those resolve a
  token through a probe element, and `sk-projects-screen.a11y.test.ts:330` reads `--sk-surface-page` directly.
- The stylelint validator accepts only `var(--sk-…)` values (`stylelint.config.mjs:161`), so project CSS cannot use
  `--ocelle-*` until #9.

**Decision (D4):** per the operator's answers (Q2, SPEC-1-04): no `--sk-*` is renamed, added or re-defined; the token
gap record (`data-model.md` § Token gap record) lists every affected `--sk-*` name with its use count and every
failing computed-value test with its assertion; each listed test is handed to #9. The screens lose project-CSS
spacing and colour until #9 lands. **Fork F3** (plan) asks the operator to confirm the sequencing knowing the scale.

## R4. Test evidence: the flow cannot run mission-ui's tests today

- `packages/mission-ui/vitest.config.ts`: browser mode, `playwright()` provider, Chromium, projects `unit` and `perf`.
- The story test runner (`tooling/speckit/bin/story-test.sh`) knows the suites `node`, `contract`, `cargo` and
  `mission-shell`. The `mission-shell` suite owns `packages/mission-shell`, `packages/mission-ui` and `vendor/ocelle`
  (`story-suites.mjs:42`), but runs only svelte-check and mission-shell's Node `logic` project; mission-shell's
  browser `unit` project is dormant (#69). **No suite runs mission-ui's vitest at all.** A mission-ui phase's tests
  would be selected and never executed, so `tdd-check.sh` cannot produce red/green evidence for this mission.
- The workspace pins Playwright 1.62.1, which expects Chromium build 1234; the shared browser cache holds build 1243
  (`/opt/pw-browsers`), and the download host is blocked (#69). With the cached browser passed as
  `executablePath`, mission-ui's vitest starts and runs in this container: a probe of
  `test/sk-phase-bar.test.ts` reached the test file and failed on `import "@spec-kitty/elements"` in
  `sk-shell-nav-item.ts:3`, as expected.
- `tdd-check.sh` needs, per phase: red commits with assertion failures (exit 1), final tests failing on base, and the
  whole selected suite passing at HEAD. Every mission-ui test imports `src/index.ts`, which imports every element, so
  on base no test file loads (exit 2, a bare package: never counted as red), and no phase can be green while any
  `@spec-kitty` import remains anywhere in `src`.

**Decision:** **Fork F1** (evidence runner) and **Fork F2** (phase shape) in the plan. The recommended options are a
prerequisite story-suite change (F1 a) and the phase shape of plan § Phases (F2 a).

## R5. Studio element registration and the shell

- `packages/mission-ui/src/index.ts:1-62` is the only place Studio elements are registered (15 guarded
  `customElements.define` calls). mission-shell imports the root (`import '@moes-media/mission-ui'` in
  `src/ui/MissionShell.svelte:5` and `harness/BindingHarness.svelte:6`).
- `ConnectionBanner.svelte:7-13,22` maps states to `<sk-notice tone announce message>` with an `h2 slot="heading"`
  (tones info, attention, danger, neutral; announce polite or assertive); lines 32-33 use `--sk-space-3`.
  `RefreshButton.svelte:13` renders `<sk-button slot="top-bar-actions" variant="ghost" size="sm" {label}>`.
- mission-shell tests mount the full shell (`test/shell/helpers.ts:36`); `banners.test.ts` (~53-60) asserts
  `sk-notice` `tone`/`announce` attributes including `tone:'attention'`; `refresh.test.ts:11` queries
  `:scope > sk-button`. Both are in the dormant browser `unit` project.

## R6. API differences (summary; full record in `contracts/ocelle-mapping.md`)

- Tones: Studio's `BadgeTone` (`logic/types.ts:15`) is `neutral|info|success|attention|danger|recovery`; Ocelle has
  `info|success|warning|danger|neutral`. `recovery` (review lanes, `defaults/lanes.ts:31-32`) has no counterpart.
- Slot names change on almost every header-like element (`title` → `heading`, `supporting` → `description`, ...).
- Most `::part()` names mission-ui targets do not exist on the Ocelle elements; per SPEC-1-03 those overrides are
  dropped.
- Events: `sk-action-row-activate` → `ocelle-action-row-activate` (`{ rowId }`, bubbles, composed, cancelable);
  `ocelle-button` still fires native `click`; `ocelle-form-input-change` fires on commit only, while mission-ui's
  search listens to native `input` (native `input` events are composed, so they cross the shadow boundary; the plan
  pins this with a test); `ocelle-segmented-choice-change` replaces the filter group's own button handling.
- `ocelle-notice` `announce` is a boolean; politeness follows tone (polite for info, success, neutral; assertive for
  warning, danger).

**Decision (D5):** Studio keeps its own tone vocabulary (`BadgeTone`, the shell's tone list) and maps it at the render
boundary with one function per package: `attention` → `warning`, `recovery` → `info`, others unchanged. The text label
carries the review meaning that `recovery`'s colour carried. Recorded as a difference with its visible effect.

## R7. Exceptions this mission retires (FR-022)

From `eslint.config.mjs` and `stylelint.config.mjs` (the two registers; prose in `packages/mission-ui/README.md:215-228`):

| Id | Register | What it allows | After this mission |
|---|---|---|---|
| E-01 | eslint 287-304 | raw `button.sk-segmented-choice__item` in `sk-filter-toggle-group.ts` | retired: `ocelle-segmented-choice` |
| E-02 | eslint 307-310 | workflow board, lane, progress classes in the board | retired |
| E-03 + Ops/pipeline gaps | eslint 312-325 | empty-state, progress classes in missions, ops, pipeline | retired |
| E-17 | eslint 327-351 | timeline, facts, progress, breadcrumbs, empty-state classes in the WP screen | retired |
| E-27 | eslint 376-397 | facts, pill-tag, empty-state, progress classes in the artifact screen | retired |
| E-29 | eslint 380-386, stylelint 462-473 | raw `button.sk-pill-tag` and its ellipsis | retired: `ocelle-pill-tag interactive` |
| E-18 | stylelint 278-297 | `sk-card`/`sk-section-header` restyle in WP panel-parts | dropped (SPEC-1-03) |
| E-31 (a)-(d) | stylelint 545-570, 641 | `sk-action-row::part(row)` hover paint, `sk-pill-tag::part(tag)` nowrap, outline, mono | dropped (SPEC-1-03) |
| E-34 (a)-(d) | stylelint 670-760 | `sk-page-header` typography, header band, 44px button in projects header-parts | dropped (SPEC-1-03) |
| E-22 (comment) | stylelint 336-344 | `sk-button::part(button)`, `sk-card::part(card)`, `sk-action-row::part(...)` paddings | dropped where it names a swapped element |
| eslint 233-235, 252-253 | eslint | `sk-notice` `tone`/`announce`, `sk-button` `variant` allowances in the artifact screen | re-worded to the Ocelle attributes or removed |

Phase 3 re-reads both registers and records the final list in `contracts/ocelle-mapping.md` § Exceptions; an entry
still needed states why. E-26, E-32, E-33, E-36 and G-12 stay (SPEC-1-02; #195-#198). E-16 and E-19 (b) stay; they
are layout and focus rules unrelated to a swapped element, and are checked at narrow width (D9).
