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
  back to initial values). This was already true on `main` since #8 (the elements do not load there, R4); this mission
  makes it visible because the code loads again.
- 52 of 193 mission-ui test files call `getComputedStyle` (372 calls). 17 files mention `--sk-`; 13 of those resolve a
  token through a probe element, and `sk-projects-screen.a11y.test.ts:330` reads `--sk-surface-page` directly.
- The stylelint validator accepts only `var(--sk-…)` values (`stylelint.config.mjs:161`), so project CSS cannot use
  `--ocelle-*` until #9.

**Decision (D4):** per the operator's answers (Q2, SPEC-1-04): no `--sk-*` is renamed, added or re-defined; the token
gap record (`specs/031-mission-ui-on-ocelle/token-gaps.md`, schema in `data-model.md` § Token gap record) lists every affected `--sk-*` name with its use count and every
failing computed-value test with its assertion; each listed test is handed to #9. The screens lose project-CSS
spacing and colour until #9 lands. **Fork F3** (plan) asks the operator to confirm the sequencing knowing the scale.
Keyboard and accessibility tests are never listable (plan D4, squad round 1), and a contrast failure is a blocking
token gap (fork PLAN-A11Y-1-007 a).

Squad round 1 adds: an `outline` shorthand whose width and colour are both undefined custom properties is invalid at
computed-value time, so its style becomes `none` and the ring disappears
(`sk-open-project-dialog/folder-list-parts.ts:50-52`); the longhand focus rules elsewhere keep `outline-style: solid`.
`tokens.css` sets no `color`, `background` or `color-scheme` property, so Studio text whose `--sk-*` colour is invalid
inherits the UA default black, also on Ocelle's dark surfaces (`ocelle-card.js:72-78`).

## R4. Test evidence: the flow cannot run mission-ui's tests today

- `packages/mission-ui/vitest.config.ts`: browser mode, `playwright()` provider, Chromium, projects `unit` and `perf`.
- The story test runner (`tooling/speckit/bin/story-test.sh`) knows the suites `node`, `contract`, `cargo` and
  `mission-shell`. The `mission-shell` suite owns `packages/mission-shell`, `packages/mission-ui` and `vendor/ocelle`
  (`story-suites.mjs:42`), but runs only svelte-check and mission-shell's Node `logic` project; mission-shell's
  browser `unit` project is dormant (#69). **No suite runs mission-ui's vitest at all.** A mission-ui phase's tests
  would be selected and never executed, so `tdd-check.sh` cannot produce red/green evidence for this mission.
- The workspace pins Playwright 1.62.1, which expects Chromium build 1234; the shared browser cache holds build 1243,
  and the download host is blocked (#69). With the cached browser passed as `executablePath`, mission-ui's vitest
  starts and runs in this container: a probe of `test/sk-phase-bar.test.ts` reached the test file and failed on
  `import "@spec-kitty/elements"` in `sk-shell-nav-item.ts:3`, as expected. Lane 032's probe (relayed by the
  orchestrator, squad round 1 fix pass 2) starts the browser offline through a per-run `PLAYWRIGHT_BROWSERS_PATH`
  directory that links build 1234 to the cached build 1243; warm cost is about 25 s for mission-ui's `unit` project
  and about 10.5 s for `perf`.
- On `main` (lane 032's probe, relayed by the orchestrator; corrects the earlier "no test file loads"): 121 of the 183
  mission-ui `unit` files and 6 of the 9 `perf` files fail to load on a bare `@spec-kitty/*` import (they reach
  `src/index.ts` or an element module), while 62 `unit` files (919 tests) and 3 `perf` files load and pass. The suite
  as a whole still exits 2 (a missing package is never counted as red).
- `tdd-check.sh` needs, per phase: red commits with assertion failures (exit 1), final tests failing on base, and the
  whole selected suite passing at HEAD. While any `@spec-kitty` import remains anywhere in `src`, the files that reach
  it do not load, so the suite exits 2 and no phase can be green.

- Story tooling (squad round 1, corrected at execution architecture receipt 1, ARCH-001): `red.sh` records one red
  per label (`phase` or `fix-N`) and replaces an earlier line with the same label; a red commit may change only
  `test_pathspec` files (and the feature's directory); `scaffold.sh` records at most one scaffold per phase, before the
  red, and refuses a scaffold commit that changes any `test_pathspec` file (`scaffold.sh:21-24`, `common.sh:95-98`).
  `test_pathspec` already holds `packages/mission-shell/test/**`, and lane 032 adds `packages/mission-ui/test/**`
  (032's plan D3, its T012), so once 032 is merged every file under both test trees (support modules and fixtures
  included) is a test path: it can go in a red commit and never in a scaffold. `gates/markdown-lint.selftest.ts` matches `test_pathspec`, but
  `story-suites.mjs` `runnerOf` maps no suite to it today, so changing it makes a run unusable; closed by 032's D-2
  (a story suite runs the gate self-tests when `gates/**` changes; plan § Phases step 0, O-1 decided (a)).
  `scripts/*.test.mjs` are run by the `node` suite.
- On `main`, 032's suites cannot run green while mission-ui imports `@spec-kitty/*` (gates/dormant.json
  `unit-tests`), and shared inputs select every suite (`story-suites.mjs:38`). The interface 031 needs is pinned in
  plan § Phases step 0.
- mission-shell's browser `unit` project cannot start on `main`: mission-shell resolves svelte 5.57.1 while
  vite-plugin-svelte resolves 5.60.2 (issue #203, relayed by the orchestrator). #203 is a separate change (lane 033) that
  lands on `main` before 031's phase 1 (plan § Phases step 0, O-2 decided (a)); 031 does not fix it.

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
  `:scope > sk-button`. Both are in the dormant browser `unit` project. `banners.test.ts:202` and `:224` also query
  mission-ui's chrome Retry `sk-button` (`shell-parts.ts:221-222`, swapped in G2), and `props.test.ts:189` queries the
  banner's `sk-notice` (G8, the last phase-2 group, ARCH-003 a); no other mission-shell test names a library tag.
- `ConnectionBanner.svelte:9` (`reconnecting: { tone: 'attention', announce: 'polite' },`) is the anchor of visual
  plant P-6 (`gates/plants/visual/plant.json:11`), checked by the active gate-proof test
  (`scripts/gate-proof/gate-proof.test.mjs:508-522`), and is fixed by
  `kitty-specs/mission-shell-01M50D2J/contracts/connection-presentation.md:8-20`; plan D5 keeps it byte-identical.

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
  warning, danger), unless the host has role `status` (polite) or `alert` (assertive), which sets politeness
  independently of tone (`ocelle-notice.js:250-262`).
- Further differences found at squad round 1 (all in `contracts/ocelle-mapping.md`): `ocelle-status-indicator` has no
  slot; `ocelle-action-row` has no static mode, its `icon` slot is aria-hidden and its `trailing-text` renders only for
  `layout="record"` links; `ocelle-breadcrumbs` has no activatable or inert non-link crumb; `ocelle-context-sidebar` is
  a navigation landmark; `ocelle-segmented-choice` is a roving `toolbar` with exactly one segment pressed;
  `ocelle-workflow-lane` is a group with no heading; `ocelle-button`, `ocelle-pill-tag`, `ocelle-segmented-choice` and
  `ocelle-form-input` dispatch bubbling, composed events.

**Decision (D5):** Studio keeps its own tone vocabulary (`BadgeTone`, the shell's tone list) and maps it at the render
boundary with one function per package: `attention` → `warning`, `recovery` → `info`, others unchanged. The text label
carries the review meaning that `recovery`'s colour carried. Recorded as a difference with its visible effect.
Politeness is carried by the host role (polite → `status`, assertive → `alert`), so it does not change (fork
PLAN-SVELTE-1-002 a).

## R7. Exceptions this mission retires (FR-022)

From `eslint.config.mjs` and `stylelint.config.mjs` (the two registers; prose in `packages/mission-ui/README.md:215-228`),
completed at squad round 1 (PLAN-FRONTEND-1-002, PLAN-CORRECTNESS-1-005, PLAN-FRONTEND-1-001). Line numbers are those
at the plan's base; phase 4 re-reads both registers.

| Id | Register | What it allows | After this mission |
|---|---|---|---|
| E-01 | eslint 287-304 | raw `button.sk-segmented-choice__item` in `sk-filter-toggle-group.ts` | retired: `ocelle-segmented-choice` (fork PLAN-A11Y-1-001 a); the whole block, its `classOnly(['sk-segmented-choice'])` row included, in phase 4 (T056) |
| E-14 | stylelint 528-538 | per-corner radius and shared inner border on the filter group's segmented buttons (sunset: a joined segmented choice) | retired: `ocelle-segmented-choice joined` |
| E-02 | eslint 307-310 | workflow board, lane, progress classes in the board | retired |
| E-03 + Ops/pipeline gaps | eslint 312-325 | breadcrumbs, empty-state, progress classes in missions, ops, pipeline | empty-state and progress retired; `sk-breadcrumbs` kept for the pipeline trail, re-worded with sunset #201 |
| E-17 | eslint 327-351 | timeline, facts, progress, breadcrumbs, empty-state classes in the WP screen | retired except `sk-breadcrumbs` in `header-parts.ts`, re-worded with sunset #201 |
| shell-parts progress | eslint 268-286 | `sk-progress` classes in `sk-mission-shell/shell-parts.ts` (operator ruling) | retired in phase 4 (T056); the last class use goes in G6, the override stays until then (I4 = a) |
| Projects progress | eslint 348-355 | `sk-progress` classes in projects `row-parts.ts`, `state-parts.ts` (WP06 ruling) | retired in phase 4 (T056); the last class use goes in G6, the override stays until then (I4 = a) |
| Drift families | eslint 431-445 | `sk-data-table` in `table-parts.ts`, `sk-facts` in `detail-parts.ts`, `sk-empty-state`/`sk-progress` in `state-parts.ts` | retired in phase 4 (T056); the last class use goes in G6, the override stays until then (I4 = a) |
| E-27 | eslint 376-397 | facts, pill-tag, empty-state, progress classes in the artifact screen | retired |
| E-29 | eslint 380-386, stylelint 462-473 | raw `button.sk-pill-tag` and its ellipsis | retired: `ocelle-pill-tag interactive` |
| R4 allowlist | eslint 200-262; `gates/markdown-lint.selftest.ts:386-397` | the artifact screen's reviewed tags, attributes and listeners (`sk-button`, `sk-notice`, E-29 `button`, `tone`, `announce`, `variant`, `class`, `type`) | edited in G2 and G6 green commits: Ocelle names added with reasons, unused names removed, self-test updated; security-lens review (fork PLAN-FRONTEND-1-001 a) |
| shell-markup message | eslint 524; `eslint-rules/index.mjs:29`, `:33` | messages naming "the sk-* elements" | re-worded to the Ocelle elements, prefixes kept (phase 4) |
| E-18 | stylelint 278-297 | `sk-card`/`sk-section-header` restyle in WP panel-parts | dropped (SPEC-1-03) |
| E-18 extension | stylelint 980-998 | the Drift panel's `sk-card` plus `sk-section-header` restyle | dropped (SPEC-1-03) |
| E-21 shared-parts | stylelint 319-327 | every pill ellipsizes through `sk-pill-tag::part(tag)` | dropped (Ocelle's pill ellipsizes when interactive) |
| E-21 chain-parts | stylelint 328-335 | `sk-button::part(button)` in WP chain-parts | dropped (SPEC-1-03) |
| E-22 (comment) | stylelint 336-344 | `sk-button::part(button)`, `sk-card::part(card)`, `sk-action-row::part(...)` paddings | dropped where it names a swapped element |
| E-31 (a)-(d) | stylelint 545-570, 641 | `sk-action-row::part(row)` hover paint, `sk-pill-tag::part(tag)` nowrap, outline, mono | dropped (SPEC-1-03) |
| E-34 (a)-(d) | stylelint 670-760 | `sk-page-header` typography, header band, 44px button in projects header-parts | dropped (SPEC-1-03) |
| E-37 detail-parts with G-10 | stylelint 876-890 | paint on the authority pill's part | dropped (SPEC-1-03) |
| E-37 panel-parts | stylelint 938-955 | the panel label in the `sk-section-header` eyebrow slot | dropped (SPEC-1-03) |
| E-40 page badge clause | stylelint 1025-1041 | `sk-pill-tag[data-ops-page-badge]::part(tag)` | dropped (SPEC-1-03) |
| Ops G-7 | stylelint 1059-1069 | `sk-pill-tag[data-ops-badge]` paint | dropped (SPEC-1-03) |
| Ops G-4 | stylelint 1070-1080 | `[data-ops-state] > .sk-empty-state` dashed card paint | dropped (SPEC-1-03); the #11 inline empty-state role decision is recorded in the mapping record |
| Ops G-6 | stylelint 1093-1105 | empty-look typography | dropped where it styles the swapped empty state; otherwise kept with a live selector named |
| E-12 metric clause | stylelint 224-236 (pipeline-parts) | the metric row layout part rules | the metric row becomes `ocelle-metric layout="row"`; the rest of E-12 (the inspector panel) stays |
| eslint 233-235, 252-253 | eslint | `sk-notice` `tone`/`announce`, `sk-button` `variant` allowances in the artifact screen | part of the R4 row above |

Phase 4 re-reads both registers and records the final list in `contracts/ocelle-mapping.md` § Exceptions; an entry
still needed states why and names a selector that still exists in its file (stylelint scopes by file, so a stale grant
fails no lint). Every eslint `classOnly` override this table retires (E-01's `sk-segmented-choice` row, E-02, the
retired parts of E-03 and E-17, shell-parts progress, projects progress, the Drift families, E-27) stays until phase 4
like the stylelint grants (analysis I1 = a, I4 = a): phase 2 removes the class uses only. Each
`scripts/stylelint-exceptions.test.mjs` case that pins a retired entry is flipped to a refusal case in phase 4's red
(T055), before that retirement (T056): the stylelint cases of T055's list and the ESLint cases that pin a retired
override (the E-17 granted-prefix rows other than `sk-breadcrumbs` in `header-parts.ts`, the E-27 granted-prefix rows,
the Drift class rows, the projects `sk-progress` rows of the WP06 ruling, and the E-29 raw pill button). E-26, E-32, E-33, E-36 and G-12 stay (SPEC-1-02; #195-#198). E-16 and E-19 (b) stay; they are
layout and focus rules unrelated to a swapped element, and are checked at narrow width (D9).
