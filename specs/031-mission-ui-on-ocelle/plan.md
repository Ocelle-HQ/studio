# Implementation Plan: mission-ui on Ocelle, the first buildable bundle

**Branch**: `claude/031-ocelle-base` | **Date**: 2026-12-30 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/031-mission-ui-on-ocelle/spec.md` (approved 2026-12-30, `approvals.md`)

## Summary

Remove every `@spec-kitty/*` import from mission-ui's source (27), its tests (122) and Storybook's preview (2), and
render each library primitive with its vendored Ocelle element at `ca11119`. Each module that renders an `ocelle-*`
tag registers it by importing that tag's per-element entry (D2), mission-shell included. Tests and Storybook load
`@ocelle/tokens/tokens.css` (D3). No `--sk-*` changes (D4). Studio's public surface stays as it is (D6), and every API
difference is recorded in `contracts/ocelle-mapping.md` (FR-021).

Research found facts that shape how this mission can be proven; the operator decided the three forks on 2026-12-30
(relayed by the orchestrator, recorded in § Complexity Tracking and § Forks): F1 (a), F2 (a), F3 (a).

- **No flow suite runs mission-ui's tests** (research § R4). `tdd-check.sh` would select mission-ui's paths and run
  none of its tests, so no phase of this mission can produce red/green evidence as the flow requires. **Fork F1.**
- **No test can load until every `@spec-kitty` import is gone**, because every test imports `src/index.ts`, which
  imports every element (R4). So the phase shape cannot follow import groups one phase each and stay green. **Fork F2.**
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
eslint and stylelint (active gates). The flow's runner for these is Fork F1.

**Target Platform**: Chromium (the hosts' webviews and Storybook). The two themes of `@ocelle/tokens`
(`data-theme="light|dark"`, `prefers-color-scheme`).

**Project Type**: web component library (mission-ui) and a Svelte shell (mission-shell) consumed by two hosts.

**Performance Goals**: no new ceiling. mission-ui's existing `*.perf.test.ts` ceilings stay unchanged and must pass.

**Constraints**:
- FR-004: no package, alias, resolver, mock or file providing `@spec-kitty/*`; no new local stand-in.
- FR-012 and stylelint: project CSS stays layout-only with `var(--sk-…)` values (the validator accepts nothing else
  until #9); no styling of Ocelle internals; no paint or size override carried onto Ocelle parts.
- FR-015: public tags, attributes, properties, slots, parts and events unchanged.
- FR-024: no change to `.github/workflows/ci.yml`, `gates/dormant.json`, `contracts/`, `crates/`, `vendor/ocelle/`, or
  the hygiene and locked-fetch rules.

**Scale/Scope**: 19 source files with imports, 14 element directories with swaps (about 60 source files touched),
2 Svelte components, 122 test-file import lines, about 30 test files whose library selectors change, 2 lint
configurations, 2 READMEs, the mission-ui manifest. Four phases (§ Phases).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I Screens perform no I/O | Rendering changes only; registration imports are module imports, not I/O. No fetch, timer or storage is added. | Pass |
| II Host and app boundaries | No host, adapter or core change. mission-shell gains a direct dependency on `@ocelle/elements` for what it renders (D2); the dependency direction (shell → library) is new and explicit instead of implicit through mission-ui. Declared as the architectural change of this mission. | Pass (architectural, declared) |
| III Contracts | No change under `contracts/` or to any Rust struct. Studio event names and payloads are kept (D6); FR-016's manifest comparison pins them. | Pass |
| IV Accessibility, keyboard, visual | Keyboard and a11y assertions are kept (FR-019); icon-only buttons get labels (D7); announcements kept with tone-driven politeness recorded (D5). Visual baselines are not updated (the `visual` gate is dormant until #17); themes, narrow width and long text get the evidence of D9. | Pass |
| V Ocelle design-system conventions | Every primitive in scope is rendered with its Ocelle element; no new stand-in; exceptions whose sunset is met are retired (FR-022, research § R7). Existing stand-ins outside #10-#13 stay with their follow-ups (#195-#198, #14). | Pass |
| VI Naming | Public `sk-*` element and event names stay (Q3; VI allows the migration to defer them). No Studio element takes the `ocelle-` prefix. | Pass |
| VII Hygiene | No absolute paths, usernames or real data in fixtures, records or evidence; evidence is redacted before commit. Ocelle files stay byte-identical (vendor-integrity rule). | Pass |
| VIII Test-first | Every behaviour change starts with a red commit (§ Evidence). Phase 1 makes the suite loadable and is the one runner-setup exemption, judged by the reviewer. Runnability of the evidence depends on Fork F1. | Pass with F1 (a); see Complexity Tracking |
| IX Independent review | Standard review per phase; the operator decides F1-F3 and every acceptance. | Pass |
| X Commits | DCO, conventional commits, merge not rebase. | Pass |

Post-design re-check: unchanged.

## Design decisions

See `research.md` for the evidence and rejected alternatives.

- **D1 Scope source of truth.** The triage record's per-line table and `contracts/ocelle-mapping.md` are the work
  list. A swap not in the mapping record is not done; a difference found during implementation is added to the record
  in the same commit as the code that handles it.
- **D2 Registration: co-located per-element imports** (FR-013, `contracts/registration.md`). A module that renders
  `<ocelle-x>` in a template has `import '@ocelle/elements/ocelle-x.js';` among its imports, mission-shell's Svelte
  components included. `src/index.ts` keeps registering only Studio elements. A guard test
  (`packages/mission-ui/test/ocelle-registration.test.ts`) reads every source file through
  `import.meta.glob('../src/**/*.ts', { query: '?raw', eager: true })` and fails for any file that renders an
  `ocelle-*` tag without importing its entry, or imports an entry it does not render; a mission-shell twin covers
  `src/**/*.svelte`. Runtime assertions (FR-014) check `customElements.get(tag)` for every `ocelle-*` element in each
  Studio element's rendered tree (light and shadow) per view state, through one helper
  (`test/support/ocelle-registered.ts`) used by the existing state tests.
  **Storybook (SPEC-2-01):** `preview.ts` imports only `@ocelle/tokens/tokens.css` and the mission-ui manifest; it
  imports no element. Stories get their elements from the component modules they import (and
  `story-support/shell-frame.ts` from its own per-element imports), so a story never hides a missing registration.
- **D3 Token loading.** Tests, the missions-screen harness and `preview.ts` import `@ocelle/tokens/tokens.css`
  (research § R2). `preview-head.html` is not changed (its `--sk-*` uses are #9's).
- **D4 `--sk-*` values.** No rename, addition or re-definition (FR-020). The token gap record (`data-model.md`) is
  built in phase 1 from the code (all 55 names, use counts, files) and completed in phases 2-3 with each failing
  computed-value test.
  **A listed test (SPEC-2-02)** names: the test file and full test name; the failing assertion with expected and
  received values as vitest reports them; the `--sk-*` property it depends on; the token gap record entry it matches;
  and the phase head SHA of the run. A failing test without a matching token gap entry, or whose failure message does
  not involve a value derived from that property, is not listable and blocks.
- **D5 Tones.** Studio keeps `BadgeTone` and the shell's tone list; one mapping function per package converts at the
  render boundary: `attention` → `warning`, `recovery` → `info`, `neutral|info|success|danger` unchanged. Notices:
  Spec Kitty's `announce="off"` → no `announce`; `announce="assertive"` or polite → `announce`, with politeness now
  following tone. `ConnectionBanner` "reconnecting" becomes `warning` and therefore assertive (was attention/polite);
  recorded as a difference with its effect, and the banner test asserts the new mapping table.
- **D6 Events and public surface.** Studio listeners move to the Ocelle events (`ocelle-action-row-activate`,
  `ocelle-segmented-choice-change`, `ocelle-pill-tag-activate`; native `click` stays for `ocelle-button`). Where a
  Studio element stopped the Spec Kitty library event from leaving its shadow root (`sk-mission-shell.ts:440`, the
  board), it stops the Ocelle event in the same place, so no new event leaks to hosts. Studio events are dispatched
  as before, once per action, same payload, `bubbles`, `composed`. A surface test compares the regenerated
  `custom-elements.json` public surface (tags, attributes, properties, slots, parts, events, event types) with a
  fixture extracted from the base manifest (`test/fixtures/public-surface.base.json`, committed in phase 2's first red
  commit) and fails on any removal or rename (FR-016).
- **D7 Element-specific mappings** (full detail in `contracts/ocelle-mapping.md`):
  - `sk-button size="icon"` → `ocelle-button size="compact"` with the glyph in the `icon` slot and a `label`
    (accessible name); `ghost` → `quiet`; `sm` → `compact`.
  - `sk-action-row` slots: marker → `icon`, title → default, supporting → `description`, metadata → `trailing-text`
    (or `tags` where it held tags); `?selected` → `current="page"`; `aria-busy` → `busy`; `selectable` dropped.
    The nested retry button in `sk-projects-screen/row-parts.ts:178` (old `controls` slot) moves out of the row to a
    sibling cell of the row's layout grid, because Ocelle's row is one control and a control inside a control is
    invalid; its keyboard order and name are pinned by test.
  - Header slots: `title` → `heading`, `supporting` → `description`, `action`/`metadata` → `actions`; an eyebrow-only
    section header → `variant="eyebrow"`; `sk-card` header content → the `header` slot.
  - `sk-form-input`: live search keeps listening to native `input` (composed); a red test pins that typing updates the
    filter before commit.
  - `sk-filter-toggle-group` renders `ocelle-segmented-choice joined` with one `ocelle-segment` per option, maps
    `ocelle-segmented-choice-change` to `sk-filter-change`, and drops its hand-computed row rounding (E-01).
  - `ocelle-breadcrumbs` takes its trail through the `items` property (no slots).
  - `--narrow` progress and `--compact` timeline have no counterpart: nearest is `size="compact"` / default, recorded.
  - The E-29 pill becomes `<ocelle-pill-tag interactive label=…>` with the full title as `title`; its ellipsis comes
    from Ocelle's pill; the four pinned declarations go with E-29.
- **D8 Dropped `::part()` overrides** (SPEC-1-03). Every project rule whose selector targets a part of a swapped
  Spec Kitty element is deleted, not translated; layout-only rules on documented Ocelle parts are allowed only where a
  layout test requires them and the mapping record names them. Each deletion is listed in the mapping record with its
  visible effect.
- **D9 Themes, narrow width, long text (SPEC-2-03).** Evidence that can fail, not stories alone:
  - a theme test renders each screen's ready state under `data-theme="light"` and `data-theme="dark"` and asserts
    every rendered `ocelle-*` element is registered and has a non-zero box, and that the Ocelle tokens of the active
    theme resolve on the host (`--ocelle-color-scheme` equals the theme);
  - narrow-width tests at a 390 px viewport for the shell frame, projects and work package screens (the E-16 and E-19
    layouts) assert the screen host has no horizontal overflow (`scrollWidth <= clientWidth`);
  - long-text fixtures (a 200-character title and a path without spaces) in the WP facts, the E-29 pill and an action
    row assert no horizontal overflow and that the full text stays available (title or accessible name);
  - stories for both themes and narrow width are reviewed through the `visual` lens. Visual differences caused by D4
    are expected and are not findings unless they hide content or controls.
- **D10 Bundle evidence (FR-005).** At the end of phase 4: `pnpm --filter @moes-media/storybook-app build` (a bundle
  that imports mission-ui's entry point and every story), `pnpm --filter @moes-media/mission-ui typecheck`, and the
  full mission-ui and mission-shell test runs, recorded on the phase head with pass/fail counts and the listed tests
  (D4). These are records, not new CI gates (Q4).
- **D11 Exceptions** (FR-022). Phase 4 removes or re-words the entries of research § R7 in `eslint.config.mjs`,
  `stylelint.config.mjs` and `packages/mission-ui/README.md`, after re-reading both registers for any entry that
  names a swapped element; eslint and stylelint must pass afterwards, and a removed entry whose code still needed it
  shows up as a lint failure (so the removal is checked by the active gates).
- **D12 Documentation** (FR-023). mission-ui and mission-shell READMEs describe token loading (`tokens.css`), the
  registration rule of D2, and the mapping record. `progress-sheet.ts` is deleted once `ocelle-progress` replaces it;
  `library-sheets.ts` is deleted once empty (FR-011).

## Forks for the operator (decided 2026-12-30: F1 a, F2 a, F3 a)

**F1 - How is this mission's test evidence produced?** (research § R4)

- **(a) Recommended: a prerequisite governance change lands first.** A separate `governance-security` change (#69,
  widened) adds a `mission-ui` story suite (mission-ui's vitest `unit` and `perf` projects in Chromium, using the
  shared cached browser offline) and turns on mission-shell's `unit` project in the `mission-shell` suite, with a
  browser-start error mapped to exit 2. It lands on `main`; this branch merges `main` (orchestrator-confirmed) before
  phase 1. This mission changes no tooling.
- (b) No tooling change: implementers run the suites by hand and commit redacted logs per red and green commit;
  `tdd-check.sh` reports only svelte-check and mission-shell's `logic` project; every phase ends by operator
  acceptance (`accept.sh`), with the reviewer judging the hand-run logs. Weaker evidence, more gates.
- (c) Fold the suite change into this mission as its first phase: it touches `tooling/speckit/`, which the
  architectural class and scope roles do not cover; needs re-triage.

**F2 - Phase shape.** (research § R4: no test loads while any import remains; `tdd-check.sh` requires the whole
selected suite green at a phase head)

- **(a) Recommended: four phases** (§ Phases): 1 load (runner-setup exemption), 2 all mission-ui swaps in one phase
  with a red/green commit pair per import group, 3 mission-shell, 4 records, exceptions, docs and bundle evidence.
  One large review in phase 2, every phase head green except the D4-listed tests.
- (b) One phase per import group (seven mission-ui phases): smaller reviews, but every intermediate phase head has the
  other groups' tests failing, so each ends by operator acceptance with those failures listed.

**F3 - Sequencing with #9, knowing the scale of D4.** All 734 project-CSS uses of 55 `--sk-*` names resolve to
nothing until #9: screens lose project spacing, colours and type set by project CSS (Ocelle elements keep their own
look), and computed-value tests are listed and handed to #9 (SPEC-1-04).

- **(a) Recommended: accept, as Q2 and SPEC-1-04 decided;** #9 is the next mission after this one and the 016/017
  visual work waits for it. Phases 2 and 3 heads report the listed tests as failing, so those phases end by operator
  acceptance unless no test is listed.
- (b) Keep this branch unmerged until #9's mission is ready, then land both back to back.
- (c) Re-triage to fold #9's mapping table into this mission (scope and semver grow).

## Evidence (F1 a, F2 a)

- Phase 1: `reviews/phase-1/tdd-exempt.md`, kind `runner-setup`: before phase 1 no mission-ui test file loads (every
  file fails on a bare `@spec-kitty` import, exit 2); phase 1 changes only import lines and sheet imports so the suite
  loads. The reviewer checks that phase 1 changes no assertion and no rendering logic. The full mission-ui and
  mission-shell runs at phase 1's head are recorded (`reviews/phase-1/load-baseline.md`: every failing test with its
  first assertion), and become the red baseline phase 2 must turn green.
- Phase 2: one red commit per import group G1-G7 (§ Phases), each changing only tests, each failing by assertion on
  the previous green; the D6 surface fixture and the D2 guard test in G1's red commit. `tdd-check.sh` judges the phase.
- Phase 3: red commit for `banners.test.ts`, `refresh.test.ts` and the mission-shell registration guard, then green.
- Phase 4: red commits where behaviour is testable (none expected beyond lint); D10's runs recorded; documentation and
  exception edits checked by eslint, stylelint and hygiene. If no red commit is possible, `tdd-exempt.md` kind
  `no-behaviour`, judged by the reviewer.
- Any D4-listed test at a phase head makes `tdd-check.sh` report `fail`; the reviewer records it, and the phase ends
  by the operator's phase gate (F3 a).

## Project Structure

### Documentation (this feature)

```text
specs/031-mission-ui-on-ocelle/
├── spec.md
├── plan.md                    # this file
├── research.md                # R1-R7: registration, tokens, --sk-* scale, evidence runner, shell, API, exceptions
├── data-model.md              # mapping record entry, token gap record, listed-test entry, registration rule
├── quickstart.md              # how to check the feature end to end
├── contracts/
│   ├── registration.md        # D2: the registration rule and its guard
│   └── ocelle-mapping.md      # FR-021: the mapping record (seeded here, completed in phases 2-4)
├── reviews/                   # spec checks, squad rounds, phase reviews
└── tasks.md                   # /speckit-tasks
```

### Source Code (repository root)

```text
packages/mission-ui/src/elements/*/            # swaps, per-element imports, dropped part overrides (phase 2)
packages/mission-ui/src/library-sheets.ts      # loses every Spec Kitty sheet (phase 1), deleted when empty
packages/mission-ui/src/progress-sheet.ts      # deleted (phase 2, G6)
packages/mission-ui/src/story-support/shell-frame.ts
packages/mission-ui/src/logic/ocelle-tone.ts   # D5 mapping (new)
packages/mission-ui/test/**                    # token import lines (phase 1); selectors, registration, surface,
                                               # theme, narrow and long-text tests (phase 2)
packages/mission-ui/test/support/ocelle-registered.ts   # D2 runtime helper (new)
packages/mission-ui/test/fixtures/public-surface.base.json   # D6 fixture (new)
packages/mission-ui/custom-elements.json       # regenerated (phase 4)
packages/mission-shell/src/ui/ConnectionBanner.svelte, RefreshButton.svelte   # phase 3
packages/mission-shell/package.json, pnpm-lock.yaml   # @ocelle/elements workspace link (phase 3)
packages/mission-shell/test/shell/{banners,refresh}.test.ts, test/ocelle-registration.test.ts   # phase 3
apps/storybook/.storybook/preview.ts           # tokens.css only (phase 1)
eslint.config.mjs, stylelint.config.mjs        # exception retirement (phase 4)
packages/mission-ui/README.md, packages/mission-shell/README.md   # phase 4
```

**Structure Decision**: no new package or directory beyond two test-support files, one fixture and one small logic
module. Routing: every phase's paths are TypeScript, Svelte, JSON and lint configuration, so `route.sh` routes all of
them to `implementer-ivan` (no Lit or Svelte specialist has landed).

## Phases

0. **Precondition (F1 a):** the story-suite change is on `main` and merged into this branch with the orchestrator's
   confirmation. Until then no phase starts.
1. **Phase 1: Load** (FR-001 to FR-003 import lines, FR-004; runner-setup exemption). Remove the 17
   `@spec-kitty/elements` imports and the 10 `@spec-kitty/styles` imports from `src` (the class families lose their
   sheets; no rendering logic changes), switch the 120 token imports and `preview.ts` to `tokens.css`, drop
   `preview.ts:7`, point the two manifest tests at `@ocelle/elements/custom-elements.json`. Record the load baseline
   and seed the token gap record with the 55 names.
2. **Phase 2: mission-ui swaps** (FR-006 to FR-009, FR-011 to FR-019 for mission-ui), one red/green pair per group,
   in this order:
   - G1 registration guard (D2), runtime helper, surface fixture (D6), tone mapping (D5); leaf swaps
     `ocelle-notice`, `ocelle-metric`, `ocelle-status-indicator`, `ocelle-form-input`;
   - G2 `ocelle-button` and `ocelle-pill-tag` everywhere, E-29 pill;
   - G3 `ocelle-page-header`, `ocelle-section-header`, `ocelle-card`;
   - G4 `ocelle-context-sidebar`, `ocelle-personal-rail`, `shell-frame.ts`;
   - G5 `ocelle-action-row` (shell tree, nav item, projects, missions, board, WP files), the moved retry button;
   - G6 #11: `ocelle-facts`/`ocelle-fact`, `ocelle-empty-state`, `ocelle-progress` (deletes `progress-sheet.ts`),
     `ocelle-data-table`, `ocelle-event-timeline`/`ocelle-timeline-event`;
   - G7 #12: `ocelle-breadcrumbs`, `ocelle-segmented-choice` in `sk-filter-toggle-group`, `ocelle-workflow-board`,
     `ocelle-workflow-lane`; keyboard tests of board and filter group unchanged in what they assert;
   - then D9's theme, narrow-width and long-text tests (their own red/green pair), and the token gap record completed.
3. **Phase 3: mission-shell** (FR-010, FR-013, FR-014 for the shell; US4). `@ocelle/elements` dependency, per-element
   imports in `ConnectionBanner.svelte` and `RefreshButton.svelte`, tone mapping, `banners.test.ts` and
   `refresh.test.ts` updated to the Ocelle tags and mapping table, a test that mounts both components without
   mission-ui and asserts registration and announcement.
4. **Phase 4: records, exceptions, docs, bundle evidence** (FR-016, FR-020 to FR-023, D10, D11, D12). Regenerate the
   manifest, retire exceptions, update READMEs, finish the mapping record, record D10's runs.

## Complexity Tracking

| Item | Why needed | Simpler alternative rejected because |
|---|---|---|
| Phase 1 runner-setup exemption | No mission-ui test can load before the imports go (R4), so phase 1 has no assertion that could fail first. | Starting with swaps: their red commits would fail on import (exit 2), which the flow never counts as red. |
| One large phase 2 (F2 a) | `tdd-check.sh` needs the whole suite green at a phase head; that is only true once every group is swapped. | One phase per group (F2 b): every intermediate head red, each needing an operator acceptance. |
| Prerequisite suite change (F1 a) | Without a suite that runs mission-ui's vitest, the flow cannot verify any red or green of this mission. | Hand-run logs (F1 b): evidence not re-run by `tdd-check.sh`; folding it in (F1 c): wrong class. |

| Fork | Decision |
|---|---|
| F1 evidence runner | Decided 2026-12-30 by the operator (relayed by the orchestrator): (a). A separate governance-security prerequisite (#69 widened, lane 032, branch `claude/032-mission-ui-story-suite`) adds the `mission-ui` story suite and mission-shell's `unit` project; it lands on `main` first and this branch merges `main` once the orchestrator confirms. 031 touches no tooling. |
| F2 phase shape | Decided 2026-12-30 by the operator (relayed): (a). Four phases: P1 load (runner-setup exemption, load baseline recorded), P2 all mission-ui swaps with a red/green pair per group G1-G7, P3 mission-shell, P4 records, exceptions, manifest, READMEs and bundle evidence. |
| F3 sequencing with #9 | Decided 2026-12-30 by the operator (relayed): (a). Accepted as Q2 and SPEC-1-04 decided; listed token tests go to #9, and P2 and P3 end by operator acceptance where only listed tests remain. #9 is the next mission. |
