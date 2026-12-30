---
triage: 031
issues: [9, 10, 11, 12, 13]
decision: mission
class: architectural
areas: [lit, svelte, frontend, a11y, visual]
target: "mission-ui-on-ocelle"
in_scope: [10, 11, 12, 13]
out_of_scope: [9, 14, 50]
semver: minor
spec_prompt: "Mission per triage 031 (#10, #11, #12, #13): build the first mission-ui bundle that resolves, by removing every @spec-kitty import under packages/mission-ui/src (the 17 side-effect imports of @spec-kitty/elements and the 10 @spec-kitty/styles imports in library-sheets.ts and progress-sheet.ts) and rendering each library element and class family with its vendored Ocelle counterpart at ca11119 (the nine swaps of #10; the facts, empty-state, progress, data-table and event-timeline families of #11; the breadcrumbs, segmented-choice, workflow-board and workflow-lane families of #12; ocelle-pill-tag including E-29, ocelle-status-indicator and ocelle-metric of #13), recording every manifest difference; switch the 120 test imports of @spec-kitty/tokens and apps/storybook preview.ts:5 to @ocelle/tokens and preview.ts:7 plus the two manifest test imports to @ocelle/elements, with no --sk-* renames (#9); keep every public element and event name (no #6 rename); make ocelle-* registration explicit for mission-shell; no stand-in or mock for @spec-kitty/*; no ci.yml or gates/dormant.json change; #9, #14 and #50 stay out."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-30T15:16:10Z
---
# Triage 031: mission-ui on Ocelle, the first buildable bundle (#10, #11, #12, #13)

**Revision.** The first version of this record (commit 60bde32) scoped #10 and #13 and asked the operator four
questions. The operator answered them (relayed by the orchestrator, recorded under "Risks and open questions"): #11
and #12 fold in, the token imports move here, no #6 renames, gate reactivation is a separate change. This revision
widens the scope to #10-#13 and renames the record from `031-ocelle-element-swaps` to `031-mission-ui-on-ocelle`.
#9 was read and stays out of scope.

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
- **#11 Data display: facts, empty state, progress, data table and event timeline on Ocelle elements** (open). Five
  styles-only families move to `ocelle-facts`/`ocelle-fact`, `ocelle-empty-state`, `ocelle-progress` (replacing
  `progress-sheet.ts`), `ocelle-data-table` and `ocelle-event-timeline`/`ocelle-timeline-event`. The roles marked
  "not this mission" each get a recorded decision. It has no comments. All of these tags are in the vendored build.
- **#12 Navigation and workflow: breadcrumbs, segmented choice, workflow board and lanes on Ocelle** (open).
  `ocelle-breadcrumbs`, `ocelle-segmented-choice`/`ocelle-segment` and `ocelle-workflow-board`/`ocelle-workflow-lane`.
  Board and filter keyboard behaviour must not regress. It lists optional extras (`ocelle-workflow-canvas`,
  `ocelle-scroller`, `ocelle-tabs`, `ocelle-code-block`, `ocelle-copy-field`). It has no comments. All four required
  tags are in the vendored build.
- Related issues read: #7 (epic), #8 with the operator's vendoring decision, #14 with both operator comments (the
  029 clauses and the re-run list), #50, #17, #29 and #108.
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
| `library-sheets.ts:4-7`, `progress-sheet.ts:3` | `@spec-kitty/styles/{data-table,empty-state,event-timeline,facts,progress}` | the five data-display families | **#11** (folded, Q1) |
| `library-sheets.ts:3,9-11` | `@spec-kitty/styles/{breadcrumbs,segmented-choice,workflow-board,workflow-lane}` | the four navigation and workflow families | **#12** (folded, Q1) |
| `apps/storybook/.storybook/preview.ts:5`; 119 test files and `test/support/missions-screen-harness.ts:4` | `@spec-kitty/tokens` | token values for stories and tests | **this mission** (Q2): switched to `@ocelle/tokens`, no `--sk-*` rename |

**Totals:**

- **#10 alone** removes 5 of the 17 element imports.
- **#13 alone** removes 2 element imports and the pill-tag line.
- The other **10 element imports need #10 and #13 together.**
- **#11** removes 5 styles imports (`library-sheets.ts:4-7`, `progress-sheet.ts:3`); **#12** removes 4
  (`library-sheets.ts:3,9-11`).
- **Together, #10-#13 remove all 27 import statements in the 19 `src` files.**
- **#9 removes none of the 19 `src` files.** It renames `--sk-*` custom properties, which are not imports. Per Q2
  the token *loading* imports (the preview and the 120 test-tree files) move to this mission.

### What remains after this mission

Re-checked on this branch (`grep -rn @spec-kitty packages/mission-ui/src`): the 27 import statements are exactly the
17 element imports, `library-sheets.ts:3-11` and `progress-sheet.ts:3`, and every one has an owner above. **Nothing
under `packages/mission-ui/src` imports `@spec-kitty/*` after this mission.**

- **`sk-mission-shell.ts:30` → `progress-sheet.ts:3`** was the one frame path left over in the first version. It
  goes with #11's `ocelle-progress`, which is now in scope. The frame (`sk-mission-shell` and its parts) therefore
  compiles at landing, so mission 029's frame tests (T009 `settings` layout, T021 flyout toggle and `focusContent()`)
  can run before #14.
- What is left that names `@spec-kitty`, none of it an import that blocks a build:
  - the comment in `progress-sheet.ts:1` (goes with the file or is re-worded);
  - prose in `packages/mission-ui/README.md:3,30,32` and `packages/mission-shell/README.md:40` (the spec should
    have them updated, since they describe the loading this mission changes);
  - `gates/dormant.json` reasons (changed by the Q4 follow-up, not here);
  - the hygiene and locked-fetch rules and tests under `scripts/` and `.github/scripts/`, which refuse
    `@spec-kitty/*` on purpose and stay.
- **#9 keeps only:** the `--sk-*` → `--ocelle-*` mapping table and the about 800 renames (including
  `ConnectionBanner.svelte:32-33` and `apps/storybook/.storybook/preview-head.html`), the monospace drop (design
  review, #17) and the stylelint change to allow `--ocelle-*` and forbid `--sk-*`. Until #9 lands, `--sk-*` uses
  resolve only where Ocelle tokens or project CSS define them; see Risks.
- **#14 keeps:** the frame rebuild onto `ocelle-app-shell`, `ocelle-top-bar`, `ocelle-nav-item` and
  `ocelle-drawer`, the 029 clauses and the #29 items. It has no import of its own left.
- **#50** (vendored to npm) is independent. The vendored layout keeps package names, so imports written here
  survive.

**At landing, a bundle that registers mission-ui builds.** That unblocks 016 (PR #127), 017 (PR #128), the 029
frame tests and Storybook, and lets the dormant gates be reconsidered (Q4 follow-up).

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| #7 | epic, open | parent | Its acceptance needs no `@spec-kitty/*` and no `--sk-*`. This mission covers the element layer. |
| #8 | issue, open (work landed) | prerequisite, done | It vendored `@ocelle/*` at `ca11119` and removed `@spec-kitty/*` from every `package.json`. The operator's comment frees #13 and allows the #6 rename screen by screen. |
| #11 | issue, open | in scope (Q1 = a) | It owns 5 of the 10 `@spec-kitty/styles` imports, including the progress sheet the frame needs. |
| #12 | issue, open | in scope (Q1 = a) | It owns the other 4 lines of `library-sheets.ts`. Without it the shared module still fails to resolve. |
| #14 | issue, open | follows (depends on #10) | The frame rebuild. It carries the 029 clauses and the re-run list. It has no import left after this mission. |
| #9 | issue, open | separate mission, after | Now only the `--sk-*` mapping, monospace and stylelint (its token loading imports move here, Q2). It touches the same files about 800 times; running it in parallel would conflict on almost every file. |
| #15 | issue, open | adjacent | The hosts load Ocelle tokens and fonts. 016/017 need it for the look, not to build. |
| #17 | issue, open | follows | Baselines and design review. The `visual` gate stays dormant until then. |
| #29 | issue, open | partly answered here | `ocelle-button busy` (Refresh) and `ocelle-notice announce` (banner) come with #10. |
| #50 | issue, open | independent | Moving from vendored to npm. The vendored layout keeps package names, so the imports written here survive the swap. |
| #108 | issue, open | risk | It may re-vendor Ocelle at a later commit. Element APIs could move under this mission. |
| #6 / constitution VI | rename | out (Q3 = no) | Public element and event names stay in this mission. |
| PR #127 (016), PR #128 (017) | draft design PRs | unblocked by this mission | They need a buildable mission-ui bundle, which this mission delivers. |
| 029 (branch `claude/029-shell-settings-tools`) | mission | unblocked by this mission | Frame tests are "not run" under an exception that ends with #14. They become runnable after this mission, since #11's progress line is in scope. |
| `gates/dormant.json` | gate list | constraint, follow-up (Q4) | `typecheck`, `unit-tests`, `storybook-build` and `visual` are dormant. Not edited here; a separate governance change reactivates what passes honestly after landing. |
| `triage/009` | record | precedent | Leaves the `--ocelle-*` plant context to #9. |

## Decision and class

**Decision: one `mission` for #10, #11, #12 and #13. Class `architectural`, areas `[lit, svelte, frontend, a11y,
visual]`, semver `minor`. #9, #14 and #50 stay out.**

- **One mission.** Its goal is the first mission-ui bundle that builds. 10 of the 17 element imports need #10 and
  #13 together, and `library-sheets.ts` is one module that every data screen imports, so its nine lines (#11, #12,
  #13) only stop failing when all of them are gone. No subset of #10-#13 gives a building bundle (operator, Q1 = a).
- **Why `mission`.** It changes user-visible rendering of every screen and spans two packages. The manifest
  comparisons carry design questions, among them:
  - `ghost` → `quiet`; `size="icon"` → `compact` with `label`; tone `attention` → `warning`;
  - `sk-action-row-activate` → Ocelle's activation event, re-dispatched under the public name;
  - the pill-tag truncation tooltip;
  - #11's roles marked "not this mission" (inline empty state, dashed card paint, timeline metadata slot,
    evidence-chain tone), each needing a recorded decision;
  - #12's `sk-filter-toggle-group`: per Q3 it keeps `sk-filter-change`, so it stays as a thin wrapper around
    `ocelle-segmented-choice`.
- **Why `architectural`.** Studio's units gain a new code dependency: `packages/mission-ui` → `vendor/ocelle`
  (declared in `package.json` today, imported nowhere). A design decision is open that later work builds on (#14,
  016, 017): who registers the `ocelle-*` elements. Today `packages/mission-shell` gets `sk-button` and `sk-notice`
  as a side effect of mission-ui's library import; that implicit dependency must become explicit. It does not touch
  `contracts/` or the Rust side, so it is not `cross-runtime-contract`. It changes no CI, tooling or lint
  configuration (Q4; stylelint stays with #9), so it is not `governance-security`.
- **Areas** (unchanged by the revision; #11, #12 and the token imports are all mission-ui and Storybook paths).
  - `lit` for `packages/mission-ui/` (source and tests).
  - `svelte` for `ConnectionBanner.svelte` and `RefreshButton.svelte`.
  - `frontend` for `apps/storybook/.storybook/preview.ts`.
  - `a11y`: focus, accessible names, `announce`, compact-button labels, and the board and filter keyboard
    behaviour #12 must keep.
  - `visual`: every screen's look changes, though the `visual` gate stays dormant until #17.
- **Semver `minor`.** Public element and event names stay (Q3 = no). The rendered primitives and the token source
  change; consumers gain the `@ocelle/*` dependency.
- **Recommended order after this mission:** the Q4 gate change; #9 tokens and stylelint; #14 frame rebuild
  (alongside or after #9); #17. #50 is independent.
- **Routing.** `tooling/speckit/governance/routing.json` lists only `rust-randy`. `lit-lilly` and `svelte-sven` are
  "planned" in `docs/development-workflow.md`, so every phase here goes to `implementer-ivan`.

## Scope

**In (#10, #11, #12, #13):**

- #10 and #13: swap the 12 library elements in mission-ui (the 14 element directories that use them, their stories
  and `story-support/shell-frame.ts`) and in mission-shell's `ConnectionBanner.svelte` and `RefreshButton.svelte`.
  Replace the raw `button.sk-pill-tag` (E-29) with `ocelle-pill-tag interactive` and drop `library-sheets.ts:8`.
- #11: render facts, empty state, progress, data table and event timeline with their Ocelle elements; remove
  `library-sheets.ts:4-7` and `progress-sheet.ts` (or its import); record a decision for each mapping role still
  missing at `ca11119`.
- #12: render breadcrumbs, segmented choice, workflow board and lanes with their Ocelle elements; remove
  `library-sheets.ts:3,9-11`; keep `sk-filter-toggle-group` and its `sk-filter-change` event as a wrapper; keyboard
  behaviour unchanged or better.
- Remove all 17 side-effect imports and `preview.ts:7`; point the two manifest test imports at
  `@ocelle/elements/custom-elements.json`.
- Q2: switch `preview.ts:5`, the 119 test files and `test/support/missions-screen-harness.ts:4` from
  `@spec-kitty/tokens` to `@ocelle/tokens`. No `--sk-*` rename.
- Make the registration of `ocelle-*` elements explicit (owner decided in the plan).
- Record each API difference. Retire or re-word exceptions whose sunset is met (E-29, and E-01 if `ocelle-button`
  covers the ARIA passthrough).
- Update mission-ui's `custom-elements.json`, the generated mission-shell typings if the manifest changes, and the
  READMEs' description of what loads the tokens and elements.

**Out:**

- #9: the `--sk-*` → `--ocelle-*` mapping and renames, monospace, stylelint.
- #14: the frame rebuild. #15: host token loading. #17: baselines. #50: npm.
- #12's optional extras (`ocelle-workflow-canvas`, `ocelle-scroller`, `ocelle-tabs`, `ocelle-code-block`,
  `ocelle-copy-field`): not needed to remove an import; later issues.
- The #6 renames (Q3).
- Any `ci.yml` or `gates/dormant.json` change (Q4).
- **No stand-in or mock package for `@spec-kitty/*`, and no local stand-in element.** All counterparts are vendored,
  so constitution V needs no exception.

## Risks and open questions

**Operator answers (relayed by the orchestrator to this revision):**

- **Q1 - fold #11 and #12? Answer (a): fold both.** The mission covers #10-#13 and its goal is the first buildable
  mission-ui bundle: every `@spec-kitty` import under `packages/mission-ui/src` gone.
- **Q2 - the `@spec-kitty/tokens` test and preview imports? Answer: yes.** This mission switches the 120 test-tree
  imports and `apps/storybook/.storybook/preview.ts:5` to `@ocelle/tokens`, with no `--sk-*` renames; those stay
  with #9.
- **Q3 - rename screen by screen (#6)? Answer: no.** Public element and event names stay.
- **Q4 - gate reactivation? Answer: separate.** Reactivating the dormant gates is its own governance change right
  after landing. This mission does not edit `ci.yml` (nor `gates/dormant.json`).

No question is open for scoping.

**Risks:**

- **Size.** With #11 (rated "medium to high" in #7) and #12, this is the largest slice of #7. The plan should cut
  phases by import cluster (element swaps; data display; navigation and workflow; token imports) so each phase can
  show its own red/green.
- **`--sk-*` values under Ocelle tokens.** Q2 loads `@ocelle/tokens` in tests and Storybook while project CSS still
  uses `--sk-*` (#9). Any `--sk-*` that neither Ocelle nor project CSS defines falls back or vanishes, and tests
  that read computed token values may fail. The spec must list what is affected and keep tests honest (no
  re-defining `--sk-*` as a stand-in) rather than rename.
- **Stylelint allows only `--sk-*` values.** New `::part()` rules that need `--ocelle-*` values would fail lint until
  #9. Keep project CSS as it is, and do not style Ocelle internals.
- **Silent loss of registration.** Unregistered tags render as inert unknown elements without failing the build.
  Tests must assert that every rendered `ocelle-*` tag is defined.
- **Keyboard regressions (#12).** The board and filter group have a11y tests; they must stay green, not be
  re-baselined.
- **Visual drift without a gate.** The look changes on every screen while `visual` is dormant. Review leans on the
  stories and the `visual` lens until #17.
- **Re-vendoring (#108).** It would change the APIs compared here. Pin the comparison to `ca11119` in the spec.
- **Upstream not reachable.** The vendored build stands in for ocelle-components, which this session could not read.
