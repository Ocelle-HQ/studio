---
triage: 031
issues: [9, 10, 13]
decision: mission
class: architectural
areas: [lit, svelte, frontend, a11y, visual]
target: "ocelle-element-swaps"
in_scope: [10, 13]
out_of_scope: [9, 11, 12, 14, 50]
semver: minor
spec_prompt: "Mission per triage 031: render every Spec Kitty library element that packages/mission-ui and packages/mission-shell use with its vendored Ocelle counterpart (ca11119): the nine direct swaps of #10 and the three former gaps of #13 (ocelle-pill-tag including the raw button.sk-pill-tag of E-29, ocelle-status-indicator, ocelle-metric), comparing each API in the custom-elements manifests and recording every difference; remove the 17 side-effect imports of @spec-kitty/elements under packages/mission-ui/src, the pill-tag line of library-sheets.ts, the elements import in apps/storybook preview.ts and the two test imports of the Spec Kitty manifest, as the record's per-issue table lists; keep the public element and event names (no #6 rename); no stand-in or mock package for @spec-kitty/*; leave #9 tokens, #11, #12 and #14 to their own work unless the operator's answers to Q1 and Q2 widen the scope."
status: proposed
---
# Triage 031: Ocelle element swaps and former gaps (#10, #13); tokens (#9) after

## Issues read

- **#9 Tokens: map `--sk-*` to `--ocelle-*` and drop monospace** (open, `ocelle`). 55 tokens, about 800 uses in
  `packages/` and `apps/`, a mapping table in the docs first, stylelint changed to allow `--ocelle-*` and forbid
  `--sk-*`, and the monospace drop sent to design review (#17).
- **#10 Swap the design-library elements that have an Ocelle counterpart** (open, `ocelle`). `sk-button`,
  `sk-notice`, `sk-section-header`, `sk-action-row`, `sk-page-header`, `sk-card`, `sk-context-sidebar`,
  `sk-personal-rail` and `sk-form-input` move to their `ocelle-*` counterparts. Each manifest difference is recorded,
  and re-dispatched events keep their public names until #6.
- **#13 Gaps: pill tag, status indicator and metric** (open, labels `ocelle` and `blocked`). It was blocked on v1.0.0.
  The operator's comment on #8 (2026-12-21) says all three are now on ocelle-components `main`, so #13 is "mostly
  swaps". The vendored copy agrees: `vendor/ocelle/elements/dist` ships `ocelle-pill-tag` (with `interactive`,
  `href` and `ocelle-pill-tag-activate`), `ocelle-status-indicator` (`tone`, `label`, `pulse`) and `ocelle-metric`
  (`layout`, `label`, `display-value`). The `blocked` label is stale. This record changes no GitHub state.
- Related issues read: #7 (epic), #8 with the operator's vendoring decision, #11, #12, #14 with both operator
  comments (the 029 clauses and the re-run list), #50, #17, #29 and #108.
- Code read: every `@spec-kitty/` reference under `packages/`, `apps/` and the test tree; `library-sheets.ts`,
  `progress-sheet.ts`, `index.ts`; `gates/dormant.json`; `stylelint.config.mjs`; the `eslint.config.mjs`
  exceptions; `vendor/ocelle/VENDOR.json` and the vendored `custom-elements.json`;
  `tooling/speckit/governance/{classes,routing}.json`; `docs/development-workflow.md`; the constitution (V, VI);
  `triage/009`.
- **Not reachable:** the GitHub API for `Ocelle-HQ/ocelle-components` refused this session (403). The vendored
  build at `ca11119` stood in as the reference. It is upstream's own build output, pinned by hash.

### Inventory: the 19 files under `packages/mission-ui/src` (27 import statements)

`index.ts` registers all 15 Studio elements. So a bundle that registers mission-ui pulls in every file below.
`library-sheets.ts` is one module, so importing any sheet from it pulls in all of its `@spec-kitty/styles` imports.

- 17 side-effect imports of `'@spec-kitty/elements'`: 16 under `elements/` and `story-support/shell-frame.ts:6`.
- 9 imports of `@spec-kitty/styles/*.css?inline` in `library-sheets.ts:3-11`.
- 1 import of that kind in `progress-sheet.ts:3`.

Outside `src`:

- `apps/storybook/.storybook/preview.ts:5` imports `'@spec-kitty/tokens'` and `:7` imports `'@spec-kitty/elements'`.
- 120 test files run `import '@spec-kitty/tokens'`.
- `test/drift-part-selectors.test.ts:6` and `test/wp-part-selectors.test.ts:5` import
  `@spec-kitty/elements/custom-elements.json`. These two keep the `typecheck` gate dormant.
- `packages/mission-shell/src/ui/ConnectionBanner.svelte:22` renders `<sk-notice>` and `RefreshButton.svelte:12`
  renders `<sk-button variant="ghost" size="sm">`. Neither imports the library. Both depend on mission-ui
  registering it as a side effect, so they break silently once mission-ui stops doing so.

### Per issue: exactly which `@spec-kitty` imports each one removes

A side-effect import in an element's main file registers the library tags for that element's whole directory,
including its `*-parts.ts` files. It can be removed only when every library tag those files render is an `ocelle-*`
element. The tags each file renders are in brackets.

| File:line | Specifier | Library tags it serves | Removed by |
|---|---|---|---|
| `elements/sk-artifact-screen/sk-artifact-screen.ts:10` | `@spec-kitty/elements` | button, notice | **#10** |
| `elements/sk-mission-shell/shell-overlays.ts:8` | `@spec-kitty/elements` | button, context-sidebar, personal-rail | **#10** |
| `elements/sk-open-project-dialog/sk-open-project-dialog.ts:10` | `@spec-kitty/elements` | button, form-input, notice | **#10** |
| `elements/sk-shell-tree/sk-shell-tree.ts:14` | `@spec-kitty/elements` | action-row, section-header (story: notice) | **#10** |
| `story-support/shell-frame.ts:6` | `@spec-kitty/elements` | button | **#10** |
| `elements/sk-phase-bar/sk-phase-bar.ts:8` | `@spec-kitty/elements` | status-indicator | **#13** |
| `elements/sk-open-project-dialog/folder-list-parts.ts:7` | `@spec-kitty/elements` | pill-tag | **#13** |
| `library-sheets.ts:8` | `@spec-kitty/styles/pill-tag/sk-pill-tag.css?inline` | raw `button.sk-pill-tag` in `sk-artifact-screen/inspector-parts.ts` (exception E-29) | **#13** (`ocelle-pill-tag interactive`) |
| `elements/sk-drift-screen/sk-drift-screen.ts:14` | `@spec-kitty/elements` | button, card, notice, page-header, section-header + pill-tag | **#10 + #13** |
| `elements/sk-mission-sample/sk-mission-sample.ts:4` | `@spec-kitty/elements` | button, card, notice, section-header + pill-tag, status-indicator | **#10 + #13** |
| `elements/sk-mission-shell/shell-parts.ts:8` | `@spec-kitty/elements` | button, context-sidebar, notice, personal-rail, section-header + pill-tag | **#10 + #13** |
| `elements/sk-missions-screen/sk-missions-screen.ts:10` | `@spec-kitty/elements` | action-row, button, form-input, notice, page-header + pill-tag | **#10 + #13** |
| `elements/sk-ops-screen/sk-ops-screen.ts:5` | `@spec-kitty/elements` | button, notice, page-header, section-header + pill-tag | **#10 + #13** |
| `elements/sk-pipeline-screen/sk-pipeline-screen.ts:7` | `@spec-kitty/elements` | button, notice, page-header + metric, pill-tag | **#10 + #13** |
| `elements/sk-projects-screen/sk-projects-screen.ts:15` | `@spec-kitty/elements` | action-row, button, notice, page-header, section-header + pill-tag | **#10 + #13** |
| `elements/sk-shell-nav-item/sk-shell-nav-item.ts:13` | `@spec-kitty/elements` | action-row + pill-tag (story: notice) | **#10 + #13** |
| `elements/sk-work-package-board/sk-work-package-board.ts:8` | `@spec-kitty/elements` | action-row + pill-tag | **#10 + #13** |
| `elements/sk-work-package-screen/sk-work-package-screen.ts:10` | `@spec-kitty/elements` | action-row, button, card, notice, page-header, section-header + pill-tag | **#10 + #13** |
| `apps/storybook/.storybook/preview.ts:7` | `@spec-kitty/elements` | every story | **#10 + #13** |
| `test/drift-part-selectors.test.ts:6`, `test/wp-part-selectors.test.ts:5` | `@spec-kitty/elements/custom-elements.json` | `::part()` checks against the library manifest | **#10 + #13** (pointed at `@ocelle/elements/custom-elements.json`) |
| `apps/storybook/.storybook/preview.ts:5`; 120 test files | `@spec-kitty/tokens` | token values for stories and tests | **#9** as filed, unless Q2 moves them here |

**Totals:**

- **#10 alone** removes 5 of the 17 element imports.
- **#13 alone** removes 2 element imports and the pill-tag line.
- The other **10 element imports need #10 and #13 together.**
- **#9 removes none of the 19 `src` files.** It renames `--sk-*` custom properties, which are not imports. As filed,
  it also owns the token *loading* imports (the preview and the 120 test files).

### What remains after this mission (if Q1 is not folded)

- **#11:** `library-sheets.ts:4` (`data-table/sk-data-table.css`), `:5` (`empty-state/sk-empty-state.css`),
  `:6` (`event-timeline/sk-event-timeline.css`), `:7` (`facts/sk-facts.css`) and `progress-sheet.ts:3`
  (`progress/sk-progress.css`).
  - Sheets from `library-sheets.ts` are imported by the artifact, drift, missions, ops, pipeline and
    work-package screens.
  - `progressSheet` is imported by those screens and also by the projects screen, the work-package board and
    `sk-mission-shell.ts:30`.
- **#12:** `library-sheets.ts:3` (`breadcrumbs/sk-breadcrumbs.css`), `:9` (`segmented-choice/sk-segmented-choice.css`),
  `:10` (`workflow-board/sk-workflow-board.css`), `:11` (`workflow-lane/sk-workflow-lane.css`). These are imported by
  `sk-filter-toggle-group.ts:7`, the pipeline screen, the work-package screen and the work-package board.
- **#14:** none of its own. Every frame file's import (`shell-parts.ts`, `shell-overlays.ts`, `sk-shell-nav-item.ts`,
  `sk-shell-tree.ts`, `sk-open-project-dialog.ts`, `folder-list-parts.ts`, `shell-frame.ts`) is removed here.
  - The frame still reaches `@spec-kitty/styles` through `sk-mission-shell.ts:30` → `progress-sheet.ts:3` (#11).
  - Once #11's progress line is gone, `sk-mission-shell` compiles. Mission 029's frame tests (T009 `settings`
    layout, T021 flyout toggle and `focusContent()`) could then run before #14's rebuild.
  - #14 itself stays the rebuild onto `ocelle-app-shell`, `ocelle-top-bar`, `ocelle-nav-item` and `ocelle-drawer`,
    plus the 029 clauses and the #29 items.
- **#9:** the preview and test-file `@spec-kitty/tokens` imports (unless Q2), every `--sk-*` use (including
  `ConnectionBanner.svelte:32-33` and `apps/storybook/.storybook/preview-head.html`), the monospace drop and
  stylelint.

**So no bundle that registers mission-ui can be built until #10, #11, #12 and #13 have all landed.** This mission
alone does not unblock 016, 017, the 029 re-run or Storybook. It removes 18 of the 27 `src` import statements.

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #7 | epic, open | parent | Its acceptance needs no `@spec-kitty/*` and no `--sk-*`. This mission covers the element layer. |
| #8 | issue, open (work landed) | prerequisite, done | It vendored `@ocelle/*` at `ca11119` and removed `@spec-kitty/*` from every `package.json`. The operator's comment frees #13 and allows the #6 rename screen by screen. |
| #11 | issue, open | sibling, fold candidate (Q1) | It owns 5 of the 10 remaining `@spec-kitty/styles` imports, including the progress sheet the frame needs. |
| #12 | issue, open | sibling, fold candidate (Q1) | It owns the other 4 lines of `library-sheets.ts`. Without it the shared module still fails to resolve. |
| #14 | issue, open | follows (depends on #10) | The frame rebuild. It carries the 029 clauses and the re-run list. It has no import left after this mission. |
| #9 | issue, open | separate mission, after | Tokens and stylelint. It touches the same files about 800 times. Running it in parallel would conflict on almost every file. |
| #15 | issue, open | adjacent | The hosts load Ocelle tokens and fonts. 016/017 need it for the look, not to build. |
| #17 | issue, open | follows | Baselines and design review. The `visual` gate stays dormant until then. |
| #29 | issue, open | partly answered here | `ocelle-button busy` (Refresh) and `ocelle-notice announce` (banner) come with #10. |
| #50 | issue, open | independent | Moving from vendored to npm. The vendored layout keeps package names, so the imports written here survive the swap. |
| #108 | issue, open | risk | It may re-vendor Ocelle at a later commit. Element APIs could move under this mission. |
| #6 / constitution VI | rename | optional coupling (Q3) | Renames may happen screen by screen during #9-#14. |
| PR #127 (016), PR #128 (017) | draft design PRs | blocked downstream | They need a buildable mission-ui bundle: this mission plus #11 and #12. |
| 029 (branch `claude/029-shell-settings-tools`) | mission | blocked downstream | Frame tests are "not run" under an exception that ends with #14. They become runnable after this mission plus #11's progress line. |
| `gates/dormant.json` | gate list | constraint | `typecheck`, `unit-tests`, `storybook-build` and `visual` are dormant. `typecheck` waits only on the two manifest imports fixed here. |
| `triage/009` | record | precedent | Leaves the `--ocelle-*` plant context to #9. |

## Decision and class

**Decision: one `mission` for #10 and #13 together. Class `architectural`, areas `[lit, svelte, frontend, a11y,
visual]`, semver `minor`. #9 is a separate, later mission.**

- **One mission, not two.** 10 of the 17 element imports can only be removed when #10 and #13 have both landed
  (table above). Split into two missions, neither could delete those imports or show its screens free of the
  library. They are one change.
- **Why `mission`.** It changes user-visible rendering of every screen. Twelve manifest comparisons (attributes,
  slots, parts, events, tones) carry design questions:
  - `ghost` → `quiet`;
  - `size="icon"` → `compact` with `label`;
  - tone `attention` → `warning`;
  - `sk-action-row-activate` → Ocelle's activation event;
  - the pill-tag truncation tooltip.
  It also spans two packages.
- **Why `architectural`.** Studio's units gain a new code dependency: `packages/mission-ui` → `vendor/ocelle` (today
  it is declared in `package.json` but imported nowhere). A design decision is also open that other work builds on
  (#11, #12, #14, 016, 017): who registers the `ocelle-*` elements. Today `packages/mission-shell` gets `sk-button`
  and `sk-notice` as a side effect of mission-ui's library import. That implicit dependency must become explicit. It
  does not touch `contracts/` or the Rust side, so it is not `cross-runtime-contract`. Gate reactivation stays out
  (Q4), so it is not `governance-security`.
- **Areas.**
  - `lit` for `packages/mission-ui/`.
  - `svelte` for `ConnectionBanner.svelte` and `RefreshButton.svelte`.
  - `frontend` for `apps/storybook/.storybook/preview.ts`.
  - `a11y`: focus, accessible names, `announce`, and the label on compact buttons.
  - `visual`: every screen's look changes, though the `visual` gate stays dormant until #9 and #17.
- **Semver `minor`.** Public element and event names stay. The rendered primitives change. It becomes `major` if Q3
  brings in the #6 renames.
- **#9 is not in this mission.**
  - It removes none of the 19 blocking `src` files.
  - It changes `stylelint.config.mjs`, a lint configuration that decides what may merge, so it will likely be a
    `governance-security` change of its own.
  - Its monospace drop needs design review (#17).
  - **Recommended order:**
    1. this mission;
    2. #11 + #12, unless folded (Q1). After this step a mission-ui bundle builds, and 016, 017, the 029 re-run and
       Storybook unblock;
    3. #9 tokens and stylelint;
    4. #14 frame rebuild, alongside or after 3;
    5. #17.
  - #50 is independent.
- **Routing.** `tooling/speckit/governance/routing.json` lists only `rust-randy`. `lit-lilly` and `svelte-sven` are
  "planned" in `docs/development-workflow.md`, so every phase here goes to `implementer-ivan`.

## Scope

**In (#10, #13):**

- Swap the 12 library elements in mission-ui (the 14 element directories that use them, their stories and
  `story-support/shell-frame.ts`) and in mission-shell's `ConnectionBanner.svelte` and `RefreshButton.svelte`.
- Replace the raw `button.sk-pill-tag` (E-29) with `ocelle-pill-tag interactive`, and drop `pillTagSheet` and
  `library-sheets.ts:8`.
- Remove the 17 side-effect imports, `preview.ts:7`, and the two test manifest imports (pointed at the Ocelle
  manifest).
- Make the registration of `ocelle-*` elements explicit. Who owns it is decided in the plan.
- Record each API difference. Retire or re-word the exceptions whose sunset is met (E-29, and E-01 if `ocelle-button`
  covers the ARIA passthrough).
- Update mission-ui's own `custom-elements.json` and the generated mission-shell typings if the manifest changes.

**Out:**

- #9: `--sk-*` → `--ocelle-*`, monospace, stylelint.
- #11 and #12: the styles-only families, unless Q1.
- #14: the frame rebuild.
- #15: host token loading.
- #17: baselines.
- #50: npm.
- The #6 renames, unless Q3.
- Any `ci.yml` or `gates/dormant.json` change (Q4).
- **No stand-in or mock package for `@spec-kitty/*`, and no local stand-in element.** All 12 counterparts are
  vendored, so constitution V needs no exception.

## Risks and open questions

**Q1 (operator's call): fold #11 and #12 into this mission?**

- **(a) Fold both** (recommended if the goal is the first buildable bundle). The mission then empties
  `library-sheets.ts` and `progress-sheet.ts`. At landing, every `src` import is gone and a bundle that registers
  mission-ui builds, which unblocks 016, 017, the 029 frame tests and Storybook. The cost: it becomes the largest
  slice of #7 (the epic rates #11 "medium to high"). Class and areas stay the same.
- **(b) Do not fold.** This mission lands #10 + #13 and a second mission takes #11 + #12. The bundle builds only after
  the second one.
- **(c) Fold #11 only.** Not recommended: `library-sheets.ts:3,9-11` (#12) still fail to resolve, and so does every
  screen that imports the module. Nothing unblocks.

**Q2 (operator's call): the 120 test files and `preview.ts:5` import `@spec-kitty/tokens`.**

- No test file that imports it can run, so this mission cannot produce honest red/green evidence (TDD is required for
  its class) unless those imports change.
- **Recommended:** this mission switches them to loading `@ocelle/tokens`, without renaming any `--sk-*` use. That
  stays #9's.
- The alternative: run #9's import part first as a small change of its own.
- Even then, screens that reach `library-sheets.ts` or `progress-sheet.ts` stay untestable until #11 and #12. Without
  the Q1 fold, only the shell tree, nav item, phase bar, mission sample and open-project dialog can show green tests.

**Q3 (operator's call): rename screen by screen (constitution VI, #6)?**

- **Recommended: no.** Renaming `sk-*` to `studio-*` here would spread into mission-shell's composition, the typings
  and the hosts, and make the change `major`.

**Q4 (operator's call): gate reactivation.**

- After this mission, `typecheck` can pass. With Q1 (a), `unit-tests` and `storybook-build` might too.
- Reactivation edits `ci.yml` and `gates/dormant.json`, which makes it `governance-security`.
- **Recommended:** one separate change per the `dormant.json` procedure, right after landing, adding only gates that
  pass honestly. This keeps CI lean.
- The alternative is to reclassify this mission as `governance-security` with `security` added.

**Risks:**

- **Stylelint allows only `--sk-*` values.** New `::part()` rules that need `--ocelle-*` values would fail lint until
  #9. Keep project CSS as it is, and do not style Ocelle internals.
- **Silent loss of registration.** Unregistered tags render as inert unknown elements without failing the build.
  Tests must assert that every rendered `ocelle-*` tag is defined, so a forgotten swap shows up red.
- **Visual drift without a gate.** The look changes on every screen while `visual` is dormant. Review leans on the
  stories and the `visual` lens until #17.
- **Re-vendoring (#108).** It would change the APIs compared here. Pin the comparison to `ca11119` in the spec.
- **Upstream not reachable.** The vendored build stands in for ocelle-components, which this session could not read.
