---
description: "Tasks for mission-ui on Ocelle, the first buildable bundle (triage 031, #10-#13)"
---

# Tasks: mission-ui on Ocelle, the first buildable bundle

**Input**: `specs/031-mission-ui-on-ocelle/`:
- plan.md (D1 to D13, § Phases, § Evidence, § Complexity Tracking)
- spec.md (US1 to US6, FR-001 to FR-026, SC-001 to SC-008)
- research.md (R1 to R7)
- data-model.md (record schemas)
- contracts/registration.md, contracts/ocelle-mapping.md
- quickstart.md

**Analysis fixes** (operator decisions relayed by the orchestrator, 2026-12-30): the findings of `analysis-report.md`
are resolved here, in plan.md (§ Analysis fixes), spec.md (L1, L2), `contracts/registration.md` and quickstart.md;
C1 = (a), an operator-approved exception for the phase-1 Storybook preview changes (T001, T005). The second analysis
pass (report of commit `6f28f891`) resolves I4 = (a) (every eslint `classOnly` override stays until T056; T055 flips
the cases that pin them), I3 (spec US6 scenario 2), U4 (the C1 exception lasts until #17's visual harness pins the
preview), L6 (T045, T056), L7 (T039, T059, quickstart § 6) and L8 (`contracts/ocelle-mapping.md`); U3 is unchanged
(step 0). The third pass (report of commit `6bc4e781`) resolves I5 = (a) (the runtime helper gets the guards' #201
allowance, T013; fork PLAN-A11Y-1-004 a), U5 (retired names per group and expected sets updated by each group's red:
T012, T013, T015, T018, T019, T023, T027, T031, T034, T037, T040, T043, T050), I6 (phase 4's head, Implementation
strategy) and L9 (spec Background); U3 stays open (step 0) and U4 is recorded by the orchestrator at the tasks gate.
The fourth pass (report of commit `33199fa7`) resolves I7 = (a) (a test already failing in `load-baseline.md` counts
as failing at a group's red when its first failing assertion at the red differs from the recorded one: data-model.md
§ Group red evidence, T024, § Checks between G1 and G6), L10 (`sk-breadcrumbs` sits in G7 unswapped because of #201,
T012), L11 (the G1 retired-selector guard is a regression check in `red-G1.md`, T019, T024) and L12 (helper expected
sets include nested Studio elements' shadow trees, § Checks between G1 and G6); U3 stays open (step 0) and U4 is
recorded by the orchestrator at the tasks gate.
The execution architecture receipt 1 (`reviews/execution/architecture-1.json`, operator decision record
`architecture-1-decision.md`) and the fifth analysis pass (report of commit `1056ee33`) are resolved here (operator
decisions relayed by the orchestrator, 2026-12-30): ARCH-001 (scaffolds hold only non-test paths; the support modules
and fixtures go in the first red commit of their phase: T012-T017, T024, T047, T051-T053), ARCH-002 (one shared constant
for the `@ocelle/elements` root and `browser.js` paths, spread into every `no-restricted-imports` block, with a lint
test: T018, T025, T052, T054), ARCH-003 = (a) (the `ConnectionBanner.svelte` and `RefreshButton.svelte` swaps, the
mission-shell workspace link and their test updates move into phase 2 as the last group G8: T046, T048-T049; phase 3
kept the shell guards, the standalone registration test and the shell layering lint, amended by C2 below), ARCH-004 =
U3 (T008 names `tooling/speckit/bin/story-suites.mjs`; the scope-check admission is dropped) and ARCH-005 = I8 (a
group's red is compared with the run at the red commit's parent, not with `load-baseline.md`: data-model.md § Group
red evidence, T024). Tasks from the former T046 on are renumbered (former T046 → T049, T048 → T050, T050 → T053, T052-T056 →
T055-T059; the former T047, T049 and T051 are split as above).
The sixth analysis pass (report of commit `3f28f866`) is resolved here (operator decisions relayed by the orchestrator,
2026-12-30): C2 = (a) (the shell static guard, with its `retired-names.ts` copy and planted registration fixtures, and
the standalone registration test, with the shell-local helper, move into G8's red, T047, so they fail before G8's green
turns them green; phase 3's red keeps the shell retired-selector guard, T051, and the layering cases, T052), U6 (T046
re-points every assertion and name on the two swapped elements to the D5/D7 mapping and declares the `refresh: <name>
has none` cases regression checks), L13 (T009 records the `node` suite's failures in `load-baseline.md`; T024) and L14
(G8's `pnpm-lock.yaml` change makes `tdd-check.sh 2` run every suite: phase 2's independent test, T050, Implementation
strategy); U4 is recorded by the orchestrator at the tasks gate. G8 and phase 3 are renumbered: the former T050's
static guard and the former T051 → T047, former T047 → T048, T048 → T049, T049 → T050, the former T050's
retired-selector guard → T051; T052-T059 keep their numbers.

**Tests**: required (constitution VIII, FR-026). Phase 1 is the one `runner-setup` exemption (plan § Evidence). Phases
2, 3 and 4 start each behaviour change with a tests-only red commit. In phase 2 each group G1-G8 has its own red/green
pair; `red.sh 2 phase` is run after every group's red commit and keeps only the last, so each group also writes
`reviews/phase-2/red-G<n>.md` (data-model.md Group red evidence), and phase 3 writes `reviews/phase-3/red-P3.md` the
same way. A test counts among a red's failing tests only when it fails at the red and either does not fail at the red
commit's parent or fails there first on a different assertion (the red commit changes only test files, so the
difference is the red's; ARCH-005, analysis I8). A red commit changes only `test_pathspec` files: `**/*.test.ts`,
`**/*.test.mjs`, everything under `packages/mission-shell/test/**` and, once lane 032 is merged (step 0), everything
under `packages/mission-ui/test/**`. So support modules and fixtures under those test trees go in the first red commit
that uses them (G1's and G8's reds in phase 2, the phase-3 red), and a scaffold commit (`scaffold.sh N`, before the red) holds
only non-test paths: phase 2's is `src/logic/ocelle-tone.ts`, and phases 3 and 4 have none (ARCH-001). A red run must
fail by assertion (exit 1); a missing package (exit 2) never counts as red. The phase-1
Storybook preview changes (T005) are not covered by any red test in this mission: they are an operator-approved
exception (C1 = a, plan § Evidence phase 1), judged by the reviewer with the `visual` lens; the exception lasts until
#17's visual harness pins the preview (U4).

**Four phases** (plan § Phases, fork F2 a). Story labels show which user story each task serves; most phases serve
several stories, because the phase cut follows import groups, not stories (fork F2 a).

**Every green commit that changes a manifest input** runs the root `pnpm manifest:generate` and commits the regenerated
`packages/mission-ui/custom-elements.json` and `packages/mission-shell/src/generated/elements.d.ts` with it (D6). No
phase-2 green deletes an eslint `classOnly` override, even when it removes the last use of its class family: every
override stays until T056, like the stylelint grants, so `scripts/stylelint-exceptions.test.mjs` passes at each
phase-2 head (D11, analysis I1 = a, I4 = a). Every difference found while swapping is added to `contracts/ocelle-mapping.md` in the commit that handles it
(D1; data-model.md Mapping record entry).

**Never** (FR-004, FR-024, FR-025): a package, alias, resolver, mock or file providing `@spec-kitty/*`; a new local
stand-in for a primitive Ocelle provides; a change to `.github/workflows/ci.yml`, `gates/dormant.json`, `contracts/`,
`crates/`, `vendor/ocelle/` or the hygiene and locked-fetch rules; a rename, addition or re-definition of a `--sk-*`
property; a public `sk-*` tag or event rename; a tooling change other than the one transition-flag line (T008).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an open task)
- **[Story]**: US1 to US6 from spec.md
- **Needs**: the prerequisite task IDs (or `none`).
- **Paths**: the repository paths the task adds (A), modifies (M), deletes (D).

---

## Before phase 1 (orchestrator, not a phase task)

Step 0 of plan § Phases. No phase starts until all of these hold, and the orchestrator confirms:

- Lane 032 (`claude/032-mission-ui-story-suite`) is on `main` and merged into this branch (merge, not rebase). Its
  plan as merged is checked against the step-0 interface: suite ids `mission-ui` and `mission-shell`; selection before
  and after the transition flag; the flag itself, still the one line `export const BROWSER_SELECTS_SOURCE = false;` in
  `tooling/speckit/bin/story-suites.mjs` with no synced copy (032's approved plan D3 and § Interface for 031, ARCH-004;
  T008); the commands; `STORY_BROWSER_CACHE` defaulting to `PLAYWRIGHT_BROWSERS_PATH`; exit 2 with a `missing-package`
  signal or a browser-start cause; per-file results for the reporter; gate self-tests run when `gates/**` changes
  (O-1 a); the `mission-shell` suite owning `packages/mission-ui/**` and `vendor/ocelle/**` (confirmed by 032's fork
  1 = a); and `test_pathspec` in `.specify/extensions/story/story-config.yml` matching `packages/mission-ui/test/**`
  (032's plan D3, its T012), which the G1 red commit relies on for the mission-ui support modules and fixtures
  (ARCH-001). Any difference, a moved or renamed flag included, goes back to the operator before phase 1.
- Lane 033 (#203, `claude/033-svelte-align`) is on `main` and merged into this branch (O-2 a), so mission-shell's
  browser `unit` project starts.

---

## Phase 1: Load — remove the imports so both suites load (US1; runner-setup exemption)

**Goal**: no `@spec-kitty/*` import is left in `packages/mission-ui/src`, `packages/mission-ui/test` or
`apps/storybook/.storybook`; both suites load; the load baseline and the token gap seed are recorded. No assertion and
no rendering logic of mission-ui or mission-shell changes (plan § Evidence, phase 1). The Storybook preview's new
`theme` global, its dark default and the canvas painted from Ocelle tokens (T005) are the one operator-approved
exception inside this exempt phase (C1 = a): they have no red test here; the reviewer judges them with the `visual`
lens, and the exception lasts until #17's visual harness pins the preview (U4).

**Independent test**: quickstart § 1 gives no output; `pnpm --filter @moes-media/mission-ui test` loads every file
(no load failure, exit 0 or 1, never 2); mission-shell's `unit`, `logic` and svelte-check run; `pnpm manifest:check`,
`pnpm lint`, `pnpm lint:styles`, `pnpm lint:no-io && pnpm test:no-io` pass; `tdd-check.sh 1` accepts the exemption.

- [X] T001 [US1] Write `specs/031-mission-ui-on-ocelle/reviews/phase-1/tdd-exempt.md` with frontmatter
  `kind: runner-setup` and a `reason` stating the facts of plan § Evidence phase 1: before phase 1, 121 of 183
  mission-ui `unit` files and 6 of 9 `perf` files fail to load on a bare `@spec-kitty` import and the suite exits 2;
  phase 1 changes only import lines, the sheet construction lines of the two sheet modules (D12), the regenerated
  manifest and typings, the one transition-flag line, and the Storybook preview (`preview.ts`, `preview-head.html`).
  The `reason` names the preview changes as they are, not as import fallout: `preview.ts` swaps its token import,
  drops its element import and adds a new `theme` toolbar global (values `light`/`dark`, default `dark`) with a
  decorator that sets `data-theme` on the document; `preview-head.html` paints `html, body` from Ocelle tokens and its
  `data-theme` script defaults to `dark`. It states that these preview changes are new Storybook behaviour that no
  test in this mission pins, carried in this phase as an operator-approved exception (analysis C1 = a, 2026-12-30,
  plan § Evidence phase 1): the reviewer judges them with the `visual` lens, and the exception lasts until #17's
  visual harness pins the preview (its end condition, analysis U4).
  It states that the reviewer checks that no assertion and no rendering logic of mission-ui or mission-shell changes.
  Commit it first, alone.
  Needs: none. Paths: A `specs/031-mission-ui-on-ocelle/reviews/phase-1/tdd-exempt.md`.
- [X] T002 [P] [US1] Remove the 17 side-effect `import '@spec-kitty/elements';` lines (FR-001), one per file:
  `src/elements/sk-projects-screen/sk-projects-screen.ts`, `sk-shell-tree/sk-shell-tree.ts`,
  `sk-open-project-dialog/folder-list-parts.ts`, `sk-open-project-dialog/sk-open-project-dialog.ts`,
  `sk-work-package-screen/sk-work-package-screen.ts`, `sk-work-package-board/sk-work-package-board.ts`,
  `sk-pipeline-screen/sk-pipeline-screen.ts`, `sk-mission-shell/shell-overlays.ts`, `sk-mission-shell/shell-parts.ts`,
  `sk-phase-bar/sk-phase-bar.ts`, `sk-mission-sample/sk-mission-sample.ts`, `sk-ops-screen/sk-ops-screen.ts`,
  `sk-missions-screen/sk-missions-screen.ts`, `sk-shell-nav-item/sk-shell-nav-item.ts`,
  `sk-artifact-screen/sk-artifact-screen.ts`, `sk-drift-screen/sk-drift-screen.ts`, and
  `src/story-support/shell-frame.ts`. Change nothing else in those files (Ocelle registration comes per group in
  phase 2, D2).
  Needs: T001. Paths: M the 17 files above under `packages/mission-ui/src/`.
- [X] T003 [P] [US1] In `packages/mission-ui/src/library-sheets.ts` remove the nine `@spec-kitty/styles` imports and
  build each exported sheet as an empty `new CSSStyleSheet()`, keeping every export name (`breadcrumbsSheet`,
  `dataTableSheet`, `emptyStateSheet`, `eventTimelineSheet`, `factsSheet`, `pillTagSheet`, `segmentedChoiceSheet`,
  `workflowBoardSheet`, `workflowLaneSheet`); do the same for `packages/mission-ui/src/progress-sheet.ts` and its one
  import, and update its header comment (D12). No consumer's `static styles` and no test import changes.
  Needs: T001. Paths: M `packages/mission-ui/src/library-sheets.ts`, `packages/mission-ui/src/progress-sheet.ts`.
- [X] T004 [P] [US1] Switch the 120 `@spec-kitty/tokens` imports under `packages/mission-ui/test/**` to
  `import '@ocelle/tokens/tokens.css';` (FR-002, D3; no `--sk-*` rename, Q2), and point
  `test/wp-part-selectors.test.ts:5` and `test/drift-part-selectors.test.ts:6` at
  `@ocelle/elements/custom-elements.json` (import line only; their assertions are judged in phase 2). The 120 token
  imports include the missions-screen harness's (`test/support/missions-screen-harness.ts:4`), which is switched like
  the others. Verify with quickstart § 1 for `packages/mission-ui/test`.
  Needs: T001. Paths: M the 122 test files under `packages/mission-ui/test/` that import `@spec-kitty/*`.
- [X] T005 [P] [US1] In `apps/storybook/.storybook/preview.ts` replace `import '@spec-kitty/tokens'` with
  `import '@ocelle/tokens/tokens.css'`, delete `import '@spec-kitty/elements'` (FR-003, SPEC-2-01: no element import
  in preview), keep the mission-ui manifest, and add a `theme` global (toolbar item, values `light`/`dark`, default
  `dark`) with a decorator that sets `document.documentElement.dataset.theme` (D2, fork PLAN-VISUAL-1-002 a). In
  `apps/storybook/.storybook/preview-head.html` paint `html, body` with `background: var(--ocelle-color-canvas)`,
  `color: var(--ocelle-color-ink)`, `font-family: var(--ocelle-font-sans)` instead of the `--sk-*` names, and make its
  `data-theme` script default to `dark` (D3, fork PLAN-VISUAL-1-001 a). Define and use no `--sk-*` there. The theme
  global, its decorator, the dark default and the canvas paint are the operator-approved exception of C1 = a (plan
  § Evidence phase 1): no red test pins them in this mission; the reviewer judges them with the `visual` lens, and
  the exception lasts until #17's visual harness pins the preview (U4).
  Needs: T001. Paths: M `apps/storybook/.storybook/preview.ts`, `apps/storybook/.storybook/preview-head.html`.
- [X] T006 [US1] Run the root `pnpm manifest:generate`; stage the regenerated
  `packages/mission-ui/custom-elements.json` and `packages/mission-shell/src/generated/elements.d.ts` if they changed,
  for the T007 load commit (D6). Run `pnpm manifest:check`, `pnpm typecheck` for mission-ui (`tsc --noEmit`) and `pnpm
  lint`; fix only import-level fallout (no assertion or rendering change).
  Needs: T002, T003, T004, T005. Paths: M `packages/mission-ui/custom-elements.json`,
  `packages/mission-shell/src/generated/elements.d.ts` (if changed).
- [X] T007 [US1] Run quickstart § 1 (no output, FR-004 searches included: no `@spec-kitty` package, alias or lockfile
  entry). Commit T002-T006 together as the load commit (`refactor(mission-ui): drop @spec-kitty imports, load Ocelle
  tokens`, signed off), with T008 in the same commit.
  Needs: T006, T008. Paths: none beyond T002-T006, T008.
- [X] T008 [US1] Flip lane 032's transition flag (032's approved plan D3 and § Interface for 031, ARCH-004, analysis
  U3): in `tooling/speckit/bin/story-suites.mjs` change the one line `export const BROWSER_SELECTS_SOURCE = false;` to
  `export const BROWSER_SELECTS_SOURCE = true;`. The file has no synced copy. With the flag on,
  `packages/mission-ui/**` and `vendor/ocelle/**` select the `mission-ui` suite and mission-shell's `unit` project, and
  `packages/mission-shell/**` selects mission-shell's `unit` project. The flag applies to runs made after the commit
  that flips it (`red.sh` and `tdd-check.sh` select with the committed tooling), so every phase-2 run selects with it
  on. Change no other tooling line. Goes into the T007 commit (plan § Phases, phase 1, operator-approved). The
  implement role's scope check already admits this path (`scope-check.sh` gives the role `*`), so no admission is
  needed. If step 0 finds the line moved or renamed in 032's plan as merged, it goes back to the operator.
  Needs: T001 and step 0. Paths: M `tooling/speckit/bin/story-suites.mjs` (one line).
- [ ] T009 [US1] Run both suites at the phase head through the story suites (`mission-ui`, `mission-shell`) and record
  `specs/031-mission-ui-on-ocelle/reviews/phase-1/load-baseline.md` (data-model.md Load baseline): every failing
  mission-ui and mission-shell test with its first failing assertion, grouped by the phase-2 group G1-G8 expected to
  turn it green (the `banners.test.ts` notice and `refresh.test.ts` button failures under G8), or by token gap entry;
  plus the totals and the head SHA. Redact paths and names (constitution VII).
  Confirm no file fails to load (no exit 2). Run the `node` story suite at the same head too and record its failing
  tests with their first failing assertions in a separate `node` section of `load-baseline.md`, or state that it has
  none: G1's red adds `scripts/import-boundaries.test.mjs`, so `red.sh 2 phase` runs the `node` suite there, and
  `load-baseline.md` is G1's parent failures (T024, analysis L13).
  Needs: T007. Paths: A `specs/031-mission-ui-on-ocelle/reviews/phase-1/load-baseline.md`.
- [X] T010 [P] [US1] Seed `specs/031-mission-ui-on-ocelle/token-gaps.md` from the code (D4; data-model.md Token gap
  record): one entry per each of the 55 `--sk-*` names used in project CSS of mission-ui and mission-shell, each with
  data-model.md `Token gap record.Id` (format `TG-NN`, numbered from `TG-01`, unique), `Token gap record.--sk-* name`
  (exactly one of the 55 names, each name in exactly one entry), `Token gap record.Uses` (count and files) and `Token
  gap record.Effect`, with `Token gap record.Tests` left empty until T050; empty `§ Listed tests` (data-model.md
  Listed test) and `§ Blocking` sections; and a `§ Hand-off` stating the judging rule for other missions until #9
  (plan § Complexity Tracking: the failing set must equal the listed set at a named commit). Count with a reproducible
  command and give the command in the file.
  Needs: T007. Paths: A `specs/031-mission-ui-on-ocelle/token-gaps.md`.
- [X] T011 [US1] At the phase head run `pnpm lint`, `pnpm lint:styles`, `pnpm manifest:check`,
  `pnpm lint:no-io && pnpm test:no-io` and record their results in `reviews/phase-1/load-baseline.md`; commit T009-T011
  (`docs(031): phase 1 load baseline and token gap seed`).
  Needs: T009, T010. Paths: M `specs/031-mission-ui-on-ocelle/reviews/phase-1/load-baseline.md`.

---

## Phase 2: mission-ui swaps G1-G7 and the shell swaps G8 (US2, US3, US4, US5, US6)

**Goal**: every library element and class family in scope renders as its Ocelle counterpart at `ca11119`, registered by
per-element imports (D2); mission-shell's `ConnectionBanner.svelte` and `RefreshButton.svelte` render `ocelle-notice`
and `ocelle-button` with their own per-element imports and the D5 mapping at render time, proven by the shell static
guard and the standalone registration test, which fail first at G8's red (G8, ARCH-003 a, analysis C2 = a); the public
surface is unchanged (D6); keyboard and accessibility behaviour holds except the D13 listed changes; every failing test
of the load baseline, mission-shell's included, turns green or is listed in `token-gaps.md`.

**Independent test**: at the phase head `tdd-check.sh 2` reports `pass` (or `fail` with only D4-listed tests, ending by
the operator's phase gate, F3 a). G8's green changes the root `pnpm-lock.yaml`, a shared input of
`tooling/speckit/bin/story-suites.mjs`, so `tdd-check.sh 2` selects every suite (`node`, `contract`, `cargo`,
`mission-shell`, `mission-ui`) once for the whole phase and runs them all for each recorded red commit, the base and
scaffold runs and HEAD (analysis L14). A failure outside the D4 list in any of them, `cargo` and `contract` included
(for example the cargo flake #62; `tdd-check.sh` has no retry), is not a listed test: like any other failure, the
reviewer records it and it goes to the operator's phase gate as usual; the registration, retired-selector and surface tests pass and reject their planted
defects; `scripts/import-boundaries.test.mjs` passes; mission-shell's `unit` and `logic` projects and svelte-check pass
apart from D4-listed tests; quickstart § 3, § 4 and the `outline` check of § 6 hold; `pnpm lint`, `pnpm lint:styles`,
`pnpm manifest:check`, `pnpm lint:no-io && pnpm test:no-io` pass; `token-gaps.md` § Blocking is empty.

**Checks between G1 and G6** (plan D2, `contracts/registration.md`, analysis U5): the static guard, the
retired-selector guard and every runtime-helper call check only `retiredThrough(<group>)`, the retired names of the
groups swapped so far. G1's red adds them at `G1`. Each later group's red (T027, T031, T034, T037, T040, T043) advances
both guards and every existing helper call to its own group, adds a helper call (with that group) to each view state
that renders its first `ocelle-*` tag in this group, and updates the expected set of every existing helper call whose
rendered subtree gains or loses an `ocelle-*` tag through its green. A call's expected set covers the light tree and
every shadow tree under the element it is called on, nested Studio elements' shadow trees included, so a call on an
ancestor (the shell, a screen hosting nested Studio elements) is updated when the swapped tag renders only inside a
nested element (L12). The advanced static guard and the updated helper calls fail at that red and are listed in
`red-G<n>.md` among the group's failing tests; one that already fails at the red commit's parent (G<n-1>'s green)
counts only when its first failing assertion at the red differs from its first failing assertion there (data-model.md
§ Group red evidence, ARCH-005, analysis I8). The advanced
retired-selector guard holds at the red (the same red re-points the group's selectors) and is declared a regression
check; so is the G1 retired-selector guard that G1's red adds (T019), declared in `red-G1.md` (L11). No green edits a
test. G8 changes only mission-shell files and advances no mission-ui check. At the phase-2 head every check uses `G7`
(T050).

### Scaffold (one commit, `scaffold.sh 2`, no test path)

- [ ] T016 [US2] Add `packages/mission-ui/src/logic/ocelle-tone.ts` with the exported signatures of the D5 tone
  and announce-to-host-role mappings and no behaviour (throws or returns a placeholder the G1 red will fail on).
  Needs: T011. Paths: A `packages/mission-ui/src/logic/ocelle-tone.ts`.
- [ ] T017 Commit T016 alone (`refactor(mission-ui): scaffold the Ocelle tone mapping`, signed off) and record it with
  `.specify/extensions/story/scripts/scaffold.sh 2`. The scaffold holds no `test_pathspec` path (ARCH-001): the support
  modules and fixtures T012-T015 are test paths once lane 032 is merged, and go in G1's red commit (T024).
  Needs: T016. Paths: none beyond T016.

### G1: guards, tone, focus rules; notice, metric, status indicator, form input

The support modules and fixtures T012-T015 are committed with G1's red tests in the one red commit of T024
(ARCH-001); they are not tests and claim no red.

- [ ] T012 [US2] Add `packages/mission-ui/test/support/retired-names.ts` exporting the 12 retired library tags and the
  10 retired class prefixes of spec US2 scenario 1: the 9 class families plus `sk-pill-tag`, which is both a retired
  tag and a retired class prefix (the E-29 `button.sk-pill-tag` / `class="sk-pill-tag"` use), so the guards catch it as
  a class as well as a `<sk-pill-tag` tag. It is the one module that names them (D2, `contracts/registration.md`). The
  mapping record still counts 12 elements and 9 families (the `sk-pill-tag*` family sits under its element entry).
  Group the names by the phase-2 group that swaps them (G1 `sk-notice`, `sk-metric`, `sk-status-indicator`,
  `sk-form-input`; G2 `sk-button`, `sk-pill-tag` tag and prefix; G3 `sk-page-header`, `sk-section-header`, `sk-card`;
  G4 `sk-context-sidebar`, `sk-personal-rail`; G5 `sk-action-row`; G6 prefixes `sk-facts`, `sk-empty-state`,
  `sk-progress`, `sk-data-table`, `sk-event-timeline`; G7 prefixes `sk-segmented-choice`, `sk-workflow-board`,
  `sk-workflow-lane`, plus `sk-breadcrumbs`) and export `retiredThrough(group)`, the names of that group and every
  earlier one (`retiredThrough('G7')` = all 12 tags and 10 prefixes) (analysis U5). No group swaps `sk-breadcrumbs`:
  gap #201 keeps both trails, so the prefix sits in G7 only so that it enters the checks last, and only the #201
  allowances apply to it; G7 makes no breadcrumb swap (analysis L10).
  Needs: T017. Paths: A `packages/mission-ui/test/support/retired-names.ts`.
- [ ] T013 [US2] Add `packages/mission-ui/test/support/ocelle-registered.ts`, the runtime helper of
  `contracts/registration.md` (FR-014): given a rendered element, the expected `ocelle-*` tag set of a view state and
  the group the call covers, it asserts the set is non-empty, equals the set rendered in light and shadow trees, each
  tag is registered, and no retired tag or class of `retiredThrough(<group>)` (from `retired-names.ts`, U5) appears;
  plus a `assertNonZeroBox` helper for D9's theme checks. **#201 allowance** (analysis I5 = a, fork PLAN-A11Y-1-004 a,
  the same as T018's and T019's #201 lists): it does not report an `sk-breadcrumbs*` class on the breadcrumb trail's
  `nav` (`nav.sk-breadcrumbs`) or its descendants when that `nav` is in the shadow root of `sk-work-package-screen`
  (`header-parts.ts`) or `sk-pipeline-screen` (`pipeline-parts.ts`), whatever element it was called on; an
  `sk-breadcrumbs*` class anywhere else, and any other retired tag or class inside the trail, still fails.
  Needs: T012. Paths: A `packages/mission-ui/test/support/ocelle-registered.ts`.
- [ ] T014 [P] [US3] Add `packages/mission-ui/test/fixtures/public-surface.base.json`, extracted from the manifest at
  the mission's base commit, not at the phase-1 head: the commit recorded in
  `specs/031-mission-ui-on-ocelle/reviews/phase-1/base.sha` (the branch head before phase 1's first commit, after the
  step-0 merges; no mission-ui source or manifest change precedes it), read with
  `git show <base>:packages/mission-ui/custom-elements.json` (tags, attributes with types, properties with types,
  slots, parts, events with their recorded payload types). Record the extraction command and the base SHA in the
  surface test's header (D6, FR-016, SC-004). A surface change made in phase 1 then shows as a difference.
  Needs: T017. Paths: A `packages/mission-ui/test/fixtures/public-surface.base.json`.
- [ ] T015 [P] [US2] Add the planted-defect fixtures of the static guard under
  `packages/mission-ui/test/fixtures/registration/` (one per rule: renders without importing, imports without
  rendering, root import, `browser.js` import, `retired-tag.ts`) and
  `packages/mission-ui/test/fixtures/retired-selectors/absence-assertion.ts` (D2). The retired tag that `retired-tag.ts`
  renders and that `absence-assertion.ts` asserts absent is a G1 tag, so both guards reject them from G1 on (U5).
  Needs: T012. Paths: A `packages/mission-ui/test/fixtures/registration/*.ts`,
  `packages/mission-ui/test/fixtures/retired-selectors/absence-assertion.ts`.
- [ ] T018 [P] [US2] Red: add `packages/mission-ui/test/ocelle-registration.test.ts` (static guard, FR-013,
  `contracts/registration.md`): reads every `src/**/*.ts` through
  `import.meta.glob('../src/**/*.ts', { query: '?raw', eager: true })`; fails per file that renders an `ocelle-*` tag
  without its per-element import, imports an entry it does not render, imports `@ocelle/elements` root or `browser.js`,
  or names a retired tag or family of `retiredThrough('G1')` (names from `retired-names.ts`, advanced by each later
  group's red, U5; Studio `sk-*` tags and the #201 breadcrumb files excluded by explicit lists); asserts a minimum file
  count and named known files; rejects each planted fixture of T015. Also add `scripts/import-boundaries.test.mjs`
  (`node` suite; ESLint `lintText` with the repository config, as `scripts/stylelint-exceptions.test.mjs` does; plan
  D2, ARCH-002): `import '@ocelle/elements';` and `import '@ocelle/elements/browser.js';` are each refused in an element
  file (`packages/mission-ui/src/elements/sk-phase-bar/sk-phase-bar.ts`), a shell `ui` file
  (`packages/mission-shell/src/ui/RefreshButton.svelte`), a shell `core/` file and a plain source file
  (`packages/mission-ui/src/index.ts`); these cases fail at this red, because no rule names `@ocelle/elements` yet. The
  existing boundaries are pinned beside them and hold at the red (regression checks in `red-G1.md`): an element file
  importing `story-support` is still refused, a shell `ui` file importing the fixture adapter (`../client/fixture`) is
  still refused, and a shell `core/` file importing `svelte` is still refused; and a per-element entry
  (`@ocelle/elements/ocelle-notice.js`) in the element file and in the shell `ui` file is not refused (positive
  control). Each case asserts the rule id and the message, not only a count.
  Needs: T012, T015. Paths: A `packages/mission-ui/test/ocelle-registration.test.ts`, `scripts/import-boundaries.test.mjs`.
- [ ] T019 [P] [US2] Red: add `packages/mission-ui/test/retired-selectors.test.ts` (D2, SC-008): reads every `*.ts`
  under `test/` with `import.meta.glob('./**/*.ts', { query: '?raw', eager: true })`, excludes by name only
  `test/support/retired-names.ts`, `test/fixtures/registration/retired-tag.ts` and
  `test/fixtures/retired-selectors/absence-assertion.ts`, allows `sk-breadcrumbs*` only in the three #201 test files;
  fails on any retired name of `retiredThrough('G1')` (advanced by each later group's red, U5); fails if an excluded path matches no file; asserts a minimum file count; rejects its
  planted fixture read explicitly. It is added in G1's red commit but holds there, because T023 re-points every G1
  selector in the same commit: T024 declares it a regression check in `red-G1.md` (analysis L11).
  Needs: T012, T015. Paths: A `packages/mission-ui/test/retired-selectors.test.ts`.
- [ ] T020 [P] [US3] Red: add `packages/mission-ui/test/public-surface.test.ts` (FR-016, SC-004, D6): compares the live
  `custom-elements.json` surface with `public-surface.base.json` and fails on any difference: a tag, attribute,
  property, slot, part or event removed, renamed or added, or an attribute or property type, or an event's recorded
  payload type, changed. The one allowed difference is the `value` description of `sk-filter-toggle-group`, matched by
  tag, member and field; before G7 it may still equal the base text, and G7's red (T043) pins the new text. Members the
  manifest marks `privacy: private` or `protected` are not public surface. A planted case, built in the test as a deep
  copy of the fixture with one property type changed, is rejected by the comparison.
  Needs: T014. Paths: A `packages/mission-ui/test/public-surface.test.ts`.
- [ ] T021 [P] [US5] Red: tone and announce tests in `packages/mission-ui/test/ocelle-tone.test.ts` (D5): `attention` →
  `warning`, `recovery` → `info`, others unchanged; polite → host `role="status"`, assertive → `role="alert"`, off →
  no live role. Widen the undeclared-event audits `sk-artifact-screen.composition.test.ts:39` and
  `sk-mission-shell.test.ts:875-889` to record every composed `CustomEvent` leaving a host, whatever its prefix, and
  assert each is a manifest event, keeping their positive control (D6).
  Needs: T017. Paths: A `packages/mission-ui/test/ocelle-tone.test.ts`; M
  `packages/mission-ui/test/**/sk-artifact-screen.composition.test.ts`, `packages/mission-ui/test/**/sk-mission-shell.test.ts`.
- [ ] T022 [P] [US5] Red: Studio-owned focus test (D9, PLAN-A11Y-1-006): with only Ocelle tokens loaded, each
  Studio-owned focusable (open-project listbox option, pipeline, source and prose focus rules) shows a non-`none`
  outline. Add it to the existing tests of those elements.
  Needs: T017. Paths: M the `*.test.ts` files of `sk-open-project-dialog`, `sk-pipeline-screen`, `sk-artifact-screen`
  under `packages/mission-ui/test/`.
- [ ] T023 [P] [US2] Red: swap tests for the G1 leaves, re-pointing their selectors to the Ocelle tags and calling the
  runtime helper (group `G1`) per view state that renders a G1 tag, with light and dark themes and non-zero boxes
  (D9): `ocelle-notice` (host role per D5,
  tone mapped; data-model.md Rewrite row for announcement checks), `ocelle-metric` (`layout="row"` in the pipeline),
  `ocelle-status-indicator` (the phase bar's glyph, phase label and status text and the sample's "Loading mission"
  found by accessible name or role and a non-zero box, not light-DOM `textContent`, D7), `ocelle-form-input` (live
  search updates the filter on native `input` before commit; the missions search label names the field and takes no
  layout space, D8). Absence assertions on a retired tag are re-pointed to the Ocelle tag with the same meaning.
  Needs: T013. Paths: M the `*.test.ts` files under `packages/mission-ui/test/` of the elements using these four tags.
- [ ] T024 [US2] Commit T012-T015 and T018-T023 alone, as one tests-only red commit (`test(mission-ui): G1 red …`,
  signed off; every path is a `test_pathspec` path, ARCH-001); run `.specify/extensions/story/scripts/red.sh 2 phase`;
  write `specs/031-mission-ui-on-ocelle/reviews/phase-2/red-G1.md` (data-model.md Group red evidence:
  `Group red evidence.Group`, `.Red commit`, `.Parent commit` (the red commit's parent, here the scaffold commit of
  T017), `.Parent failures` (for G1 the failures of `load-baseline.md`, its mission-ui, mission-shell and `node`
  sections (T009), because T017 adds only `src/logic/ocelle-tone.ts`, which no test imports before this red; if
  `red.sh 2 phase` runs a suite at this red that `load-baseline.md` does not cover, that suite's parent failures come
  from a run of it at the T017 scaffold commit, analysis L13), `.Failing tests` from the story reporter's
  per-file results at the red, redacted, each with its first failing assertion at the red: a test that fails at the
  red counts when it is not among the parent failures, or when its first failing assertion at the red differs from
  its first failing assertion at the parent (compared by source text and vitest's message, not line number alone; the
  entry then also gives the parent's assertion), while a test still failing first on the same assertion as at the
  parent is left out (ARCH-005, analysis I8: the red commit changes only test files, so a difference from the parent
  is the red's); `.Group's tests`, each among the failing or declared a regression check, the T019 retired-selector
  guard and the regression cases of `scripts/import-boundaries.test.mjs` declared regression checks, L11; T012-T015
  listed as support, not as group's tests) and commit it alone. T029, T032, T035, T038, T041, T044 and T048 apply the
  same rule, each with `.Parent commit` the previous group's green commit and `.Parent failures` the per-file results
  of the same story suites run at that commit (the run that finished that green, redacted).
  Needs: T012-T015, T018-T023. Paths: A `specs/031-mission-ui-on-ocelle/reviews/phase-2/red-G1.md`.
- [ ] T025 [US2] Green: implement `src/logic/ocelle-tone.ts` (D5); swap `sk-notice` → `ocelle-notice` (host role, text
  in the default slot), `sk-metric` → `ocelle-metric` (`layout="row"`, drop the pipeline `::part(value|label|metric)`
  rules, D8), `sk-status-indicator` → `ocelle-status-indicator` (`pulse`, dot beside Studio text, D7), `sk-form-input`
  → `ocelle-form-input` (keep the missions `::part(label)` visually hidden rule as `ocelle-form-input::part(label)`,
  drop the open-project dialog's `::part(label|control)` paint, D8), each module adding its per-element
  `import '@ocelle/elements/ocelle-x.js';` (D2). Stop `ocelle-form-input-change` at each Studio element's shadow root
  (D6). Split the `outline` shorthand at `sk-open-project-dialog/folder-list-parts.ts:50-52` into longhands with a
  literal `outline-style: solid`, and do the same for any other project `outline` shorthand containing `var()` (D9,
  quickstart § 6). In `eslint.config.mjs` refuse `@ocelle/elements` and `@ocelle/elements/browser.js` across
  `packages/*/src` without losing an existing import boundary (D2, ARCH-002): declare the two paths once, in one shared
  constant beside `SHELL_BOUNDARY_PATTERNS` (the re-spread pattern of `eslint.config.mjs:68-69`); add one
  `no-restricted-imports` block for `packages/*/src/**` carrying only that constant, placed before the three existing
  `no-restricted-imports` blocks (the elements block, `:448`; the shell boundary block, `:462`; the shell layering
  block, `:481`); and spread the constant into each of those three blocks next to their own paths and patterns. Since
  the last matching block replaces the rule's options, every file under `packages/*/src` then carries the `@ocelle`
  paths and keeps its existing patterns. Run `node --test scripts/import-boundaries.test.mjs` (every case passes) and
  `pnpm lint` as this green's lint check, and record both results in the commit message. Complete the four element rows and the § Rewrite table rows of
  `contracts/ocelle-mapping.md`, and the § Events rows of the four elements, each row giving data-model.md
  `Event decision.Event` (the event the Ocelle element dispatches at `ca11119`), `Event decision.Studio use`
  (re-dispatched as a named `sk-*` event, or not used) and `Event decision.Decision` (`stopped` or `allowed` with
  reason). Regenerate the manifest. Commit (`feat(mission-ui): G1 …`).
  Needs: T024. Paths: A/M `packages/mission-ui/src/logic/ocelle-tone.ts`; M element modules under
  `packages/mission-ui/src/elements/` using these tags (`sk-phase-bar`, `sk-mission-sample`, `sk-missions-screen`,
  `sk-open-project-dialog`, `sk-pipeline-screen`, `sk-artifact-screen` and others found by the static guard),
  `eslint.config.mjs`, `specs/031-mission-ui-on-ocelle/contracts/ocelle-mapping.md`,
  `packages/mission-ui/custom-elements.json`, `packages/mission-shell/src/generated/elements.d.ts`.

### G2: button and pill tag everywhere, E-29, icon-only names, focus walk, R4 allowlist

- [ ] T026 [P] [US5] Red: icon-only name test (D9, PLAN-A11Y-1-010): enumerate every `ocelle-button` with an empty
  default slot across all view states (the inventory of `contracts/ocelle-mapping.md` § Icon-only) and assert a
  non-empty accessible name; and the focus walk: tab through each screen's ready state and assert each focused element
  (resolved through shadow roots) has a non-`none` outline or box-shadow that no ancestor clips.
  Needs: T025. Paths: A `packages/mission-ui/test/ocelle-button-names.test.ts`, `packages/mission-ui/test/focus-walk.test.ts`.
- [ ] T027 [P] [US2] Red: re-point button and pill tests to `ocelle-button` (`quiet`, `compact`, `busy`, glyph in
  `icon`, `label`) and `ocelle-pill-tag` (status via D5); the E-29 pill as `<ocelle-pill-tag interactive>` with slotted
  text, no `title`, `disabled` when inert, re-dispatching on `ocelle-pill-tag-activate` (D7); rewrite the inspector's
  `pillTagSheet` case (`sk-artifact-screen.inspector.test.ts:14`) against the Ocelle pill (D12); long-text fixtures (a
  200-character label and a path without spaces) for the enabled and inert pill: no horizontal overflow, full text
  available (D9). Assert `ocelle-button-activate` and `ocelle-pill-tag-activate` do not leave a Studio host (D6).
  Call the runtime helper (group `G2`) per view state, in both themes, of every element that renders a button or pill,
  and update the expected sets of G1's existing calls in those states (U5, § Checks between G1 and G6); advance
  `ocelle-registration.test.ts` and `retired-selectors.test.ts` to `retiredThrough('G2')`.
  Needs: T025. Paths: M the `*.test.ts` files under `packages/mission-ui/test/` asserting `sk-button`, `sk-pill-tag` or
  `.sk-pill-tag`, or rendering a button or pill in a view state, `packages/mission-ui/test/ocelle-registration.test.ts`,
  `packages/mission-ui/test/retired-selectors.test.ts`.
- [ ] T028 [P] [US4] Red: in `packages/mission-shell/test/shell/banners.test.ts` re-point the Retry queries at `:202`
  and `:224` to the Retry `ocelle-button`, pairing the `:202` negative case with a positive control (plan § Phases G2).
  Needs: T025. Paths: M `packages/mission-shell/test/shell/banners.test.ts`.
- [ ] T029 [US2] Commit T026-T028 alone; `red.sh 2 phase`; write and commit `reviews/phase-2/red-G2.md` as in T024.
  Needs: T026-T028. Paths: A `specs/031-mission-ui-on-ocelle/reviews/phase-2/red-G2.md`.
- [ ] T030 [US2] Green: swap every `sk-button` → `ocelle-button` and `sk-pill-tag` (element and class family) →
  `ocelle-pill-tag` across mission-ui `src` (stories and `story-support/` included), with per-element imports (D2);
  name each icon-only button per the inventory and complete it from the code; the E-29 pill per D7, deleting its four
  pinned declarations and the raw `button.sk-pill-tag`; drop every `sk-button::part(button)` and
  `sk-pill-tag::part(tag)` override (D8); stop `ocelle-button-activate` and `ocelle-pill-tag-activate` at each Studio
  shadow root and at `sk-mission-shell` (D6); remove `pillTagSheet` and its consumers' references from
  `library-sheets.ts` (D12). In `eslint.config.mjs` (`sk/markdown-template-attributes`) add `{ name, reason }` entries
  for exactly the Ocelle tags, attributes and the `@ocelle-pill-tag-activate` listener the artifact screen now uses,
  remove `sk-button`, `sk-notice`, the `tone`/`announce` values and the E-29-only entries no longer used, keep the
  never-list unchanged, and update the pinned lists of `gates/markdown-lint.selftest.ts` (`:386-397`) in the same
  commit (D11, security-lens review). Delete no eslint `classOnly` override, even where the last use of its classes
  goes (E-27's `sk-pill-tag` row included), and keep the E-29 raw pill button entry: they stay until T056. Change no
  entry of `stylelint.config.mjs`: the grants of the dropped part rules (E-21, E-29, E-31 and the rest of research
  § R7) stay until T056, so `scripts/stylelint-exceptions.test.mjs` keeps passing (D11, I1 = a, I4 = a). Update the mapping record rows.
  Regenerate the manifest. Commit.
  Needs: T029. Paths: M element and story modules under `packages/mission-ui/src/`, `packages/mission-ui/src/library-sheets.ts`,
  `eslint.config.mjs` (R4 allowlist only), `gates/markdown-lint.selftest.ts`,
  `specs/031-mission-ui-on-ocelle/contracts/ocelle-mapping.md`, `packages/mission-ui/custom-elements.json`,
  `packages/mission-shell/src/generated/elements.d.ts`.

### G3: page header, section header, card; contrast

- [ ] T031 [P] [US2] Red: re-point header and card tests (slots `heading`, `description`, `actions`; eyebrow-only →
  `variant="eyebrow"`; card header in the `header` slot) with the runtime helper per view state in both themes; add the
  contrast test (D9, PLAN-VISUAL-1-005): named text in Studio markup inside `ocelle-card`, `ocelle-section-header` and
  `ocelle-page-header` has at least 4.5:1 against the nearest non-transparent ancestor background (fallback: canvas),
  per theme. Extend the focus walk to the controls G3 swaps. Helper calls, expected sets and both guards advanced to
  `G3` (U5, § Checks between G1 and G6).
  Needs: T030. Paths: M the `*.test.ts` files under `packages/mission-ui/test/` asserting these three tags or rendering
  them in a view state; A `packages/mission-ui/test/contrast.test.ts`; M `packages/mission-ui/test/focus-walk.test.ts`,
  `packages/mission-ui/test/ocelle-registration.test.ts`, `packages/mission-ui/test/retired-selectors.test.ts`.
- [ ] T032 [US2] Commit T031 alone; `red.sh 2 phase`; write and commit `reviews/phase-2/red-G3.md` as in T024.
  Needs: T031. Paths: A `specs/031-mission-ui-on-ocelle/reviews/phase-2/red-G3.md`.
- [ ] T033 [US2] Green: swap `sk-page-header`, `sk-section-header`, `sk-card` to their Ocelle counterparts with the slot
  mappings of D7 and per-element imports; drop their `::part()` overrides (E-18 and its Drift extension, E-34, E-37
  panel-parts; D8). A contrast failure is recorded in `token-gaps.md` § Blocking (screen, theme, text, measured ratio)
  and sent to the operator; it is never listed (D4, fork PLAN-A11Y-1-007 a). Update the mapping record; regenerate the
  manifest; commit.
  Needs: T032. Paths: M element modules under `packages/mission-ui/src/elements/` using these tags,
  `specs/031-mission-ui-on-ocelle/contracts/ocelle-mapping.md`, `specs/031-mission-ui-on-ocelle/token-gaps.md` (if a
  blocking gap), `packages/mission-ui/custom-elements.json`, `packages/mission-shell/src/generated/elements.d.ts`.

### G4: context sidebar, personal rail, shell frame; 390 px; contrast

- [ ] T034 [P] [US5] Red: the D13 landmark change: replace `sk-mission-shell.test.ts:266-275`'s one-complementary
  expectation with none, the navigation landmarks staying ['Global navigation', 'Section navigation'] (the sidebar
  host's own landmark, `label="Section navigation"`); re-point sidebar and rail tests (slots `head`, default,
  `bottom`) with the runtime helper per view state in both themes (FR-014, D9: sidebar, rail and shell-frame states);
  shell frame at a 390 px viewport has no horizontal overflow (`scrollWidth <= clientWidth`); sidebar
  contrast per theme (D9); extend the focus walk. Record the listed change row in the red commit's evidence. Helper
  calls, expected sets and both guards advanced to `G4` (U5, § Checks between G1 and G6).
  Needs: T033. Paths: M `packages/mission-ui/test/**/sk-mission-shell*.test.ts`, the sidebar and rail tests,
  `packages/mission-ui/test/contrast.test.ts`, `packages/mission-ui/test/focus-walk.test.ts`,
  `packages/mission-ui/test/ocelle-registration.test.ts`, `packages/mission-ui/test/retired-selectors.test.ts`.
- [ ] T035 [US5] Commit T034 alone; `red.sh 2 phase`; write and commit `reviews/phase-2/red-G4.md` as in T024.
  Needs: T034. Paths: A `specs/031-mission-ui-on-ocelle/reviews/phase-2/red-G4.md`.
- [ ] T036 [US2] Green: swap `sk-context-sidebar` → `ocelle-context-sidebar` (host landmark replaces the inner
  'Section navigation' nav, no nesting) and `sk-personal-rail` → `ocelle-personal-rail` in the shell and
  `src/story-support/shell-frame.ts`, with per-element imports; drop `::part(sidebar)`. Record the landmark row in
  `contracts/ocelle-mapping.md` § Listed changes (data-model.md Listed change: `Listed change.Test`, `.Old behaviour`,
  `.New behaviour`, `.Effect`, `.New red test`, `.Fork`). Regenerate the manifest; commit.
  Needs: T035. Paths: M `packages/mission-ui/src/elements/sk-mission-shell/*.ts`,
  `packages/mission-ui/src/story-support/shell-frame.ts`, `specs/031-mission-ui-on-ocelle/contracts/ocelle-mapping.md`,
  `packages/mission-ui/custom-elements.json`, `packages/mission-shell/src/generated/elements.d.ts`.

### G5: action row, static rows (#202), moved retry button; 390 px; long text

- [ ] T037 [P] [US2] Red: per row kind of `contracts/ocelle-mapping.md` § Action-row slots, assert the former marker,
  reference, supporting and metadata text is rendered and present in the row's accessible name or description; the
  board card's WP id, state word and subtask progress stay in the name (`sk-work-package-board.test.ts:315-318`);
  listeners on `ocelle-action-row-activate` re-dispatch the existing `sk-*` row events once per action, same payload,
  and the Ocelle event does not leave the host or the shell (D6); `?selected` → `current="page"`, `aria-busy` →
  `busy`; the projects retry button is a sibling of the row with its keyboard order and name pinned; static rows (tree
  folders inside `<summary>`, non-routable leaves, projects not-openable/loading/unavailable, WP file rows) are not
  `ocelle-action-row` and add no control, with `sk-projects-screen.a11y.test.ts:114-131`,
  `sk-projects-screen.edge.test.ts:191-199` and the shell-tree summary tests keeping their assertions; projects and
  WP screens at 390 px without overflow; an action row with a 200-character title and a path without spaces (D9);
  the runtime helper per view state in both themes for every element this group touches (FR-014, D9: shell tree, nav
  item, projects, missions, board, WP screen and shell states), with expected sets updated and both guards advanced
  to `G5` (U5, § Checks between G1 and G6); extend the focus walk.
  Needs: T036. Paths: M the `*.test.ts` files under `packages/mission-ui/test/` of `sk-shell-tree`,
  `sk-shell-nav-item`, `sk-projects-screen`, `sk-missions-screen`, `sk-work-package-board`,
  `sk-work-package-screen`, `sk-mission-shell`, and `focus-walk.test.ts`, `ocelle-registration.test.ts`,
  `retired-selectors.test.ts`.
- [ ] T038 [US2] Commit T037 alone; `red.sh 2 phase`; write and commit `reviews/phase-2/red-G5.md` as in T024.
  Needs: T037. Paths: A `specs/031-mission-ui-on-ocelle/reviews/phase-2/red-G5.md`.
- [ ] T039 [US2] Green: swap `sk-action-row` → `ocelle-action-row` in the shell tree leaves, nav item, projects,
  missions and board with the per-use slot mapping (glyphs only in `icon`; no `trailing-text`); render the static rows
  in Studio non-interactive markup (gap #202; layout-only CSS; a lint exception only if a rule requires one, with sunset
  #202, D11); move the projects retry button out of the row (`row-parts.ts:178`) to a sibling cell. Keep the
  static-row markup and the retry cell in the elements' existing source files: add no file under
  `packages/mission-ui/src` (T059's stand-in check admits none, plan D7, analysis L7). Re-point
  listeners and stop `ocelle-action-row-activate` at each Studio shadow root and at `sk-mission-shell` (D6); drop
  `sk-action-row::part(...)` overrides (E-31 (a), D8). Update the mapping record (row, slots, gap #202); regenerate the
  manifest; commit.
  Needs: T038. Paths: M `packages/mission-ui/src/elements/{sk-shell-tree,sk-shell-nav-item,sk-projects-screen,sk-missions-screen,sk-work-package-board,sk-work-package-screen,sk-mission-shell}/*.ts`,
  `eslint.config.mjs`/`stylelint.config.mjs` (only to add a #202 entry a rule requires; no existing entry changes, no
  `classOnly` override deleted),
  `specs/031-mission-ui-on-ocelle/contracts/ocelle-mapping.md`,
  `packages/mission-ui/custom-elements.json`, `packages/mission-shell/src/generated/elements.d.ts`.

### G6 (#11): facts, empty state, progress, data table, event timeline; R4 allowlist

- [ ] T040 [P] [US2] Red: re-point the class-family tests to `ocelle-facts`/`ocelle-fact` (`layout="columns"`, `label`,
  `wrap="anywhere"`), `ocelle-empty-state` (heading slot, own heading level kept), `ocelle-progress` (`size="compact"`,
  indeterminate without `value`, `label`, `value-text`), `ocelle-data-table` (native `<table>` child, tab stop only
  while overflowing), `ocelle-event-timeline`/`ocelle-timeline-event`, with the runtime helper per view state in both
  themes; WP facts with a 200-character value and a path without spaces (D9); extend the focus walk. Helper calls,
  expected sets and both guards advanced to `G6` (U5, § Checks between G1 and G6).
  Needs: T039. Paths: M the `*.test.ts` files under `packages/mission-ui/test/` asserting these families (WP, artifact,
  drift, ops, pipeline, missions, projects, shell), `packages/mission-ui/test/ocelle-registration.test.ts`,
  `packages/mission-ui/test/retired-selectors.test.ts`.
- [ ] T041 [US2] Commit T040 alone; `red.sh 2 phase`; write and commit `reviews/phase-2/red-G6.md` as in T024.
  Needs: T040. Paths: A `specs/031-mission-ui-on-ocelle/reviews/phase-2/red-G6.md`.
- [ ] T042 [US2] Green: swap the five families of #11 with per-element imports; record in the mapping record the
  decisions for the #11 "not this mission" roles (inline empty state, Ops G-4 dashed paint, timeline metadata) and the
  dropped `--narrow`/`--compact` variants; delete `progress-sheet.ts` and remove `emptyStateSheet`, `factsSheet`,
  `eventTimelineSheet`, `dataTableSheet` and their consumers' references (D12). Delete no eslint `classOnly` override,
  even where this green removes the last use of its classes (shell-parts progress, projects progress, Drift families,
  E-17 and E-27 parts, E-02 progress part, E-03 empty-state and progress parts): they stay until T056, so the E-17,
  E-27, Drift and projects `sk-progress` cases of `scripts/stylelint-exceptions.test.mjs` keep passing (D11, I4 = a).
  Extend and prune the R4 allowlist and
  `gates/markdown-lint.selftest.ts` for the artifact screen's facts, empty state and progress as in T030 (security-lens
  review). Regenerate the manifest; commit.
  Needs: T041. Paths: D `packages/mission-ui/src/progress-sheet.ts`; M `packages/mission-ui/src/library-sheets.ts`,
  element modules under `packages/mission-ui/src/elements/` using these families, `eslint.config.mjs` (R4 allowlist
  only), `gates/markdown-lint.selftest.ts`, `specs/031-mission-ui-on-ocelle/contracts/ocelle-mapping.md`,
  `packages/mission-ui/custom-elements.json`, `packages/mission-shell/src/generated/elements.d.ts`.

### G7 (#12): segmented choice, workflow board and lane; breadcrumbs kept (#201)

- [ ] T043 [P] [US5] Red: the D13 listed changes for the filter group, board and lane, each new behaviour pinned:
  `sk-filter-toggle-group.test.ts:176-188` one roving tab stop, arrows and Home/End (focused host `localName` and
  value); `:53`, `:82`, `:150`, `:222` the host's `toolbar` role and name through the accessibility tree; `:73-78` an
  unmatched value keeps the press; `:401-413` the focused `ocelle-segment` host shows a ring (`::after` outline style
  not `none`, non-zero width, no `--sk-*` value); `ocelle-segmented-choice-change` re-dispatched as `sk-filter-change`
  once and stopped at the shadow root; `sk-work-package-board.test.ts:98-117` and `:120-128` each lane a group named
  by label and count, no heading; `:399-458` the `ocelle-workflow-board` region named from its `label`, a tab stop only
  while overflowing; lane contrast per theme (D9). The breadcrumb tests (`sk-work-package-screen.a11y.test.ts:424`,
  `:507`, `sk-work-package-screen.events-4.test.ts:98`, `sk-pipeline-screen.test.ts:201`) keep their assertions. Pin
  the `value` description change in `public-surface.test.ts`. Call the runtime helper (group `G7`) per view state, in
  both themes, of the filter group (every state), the board and its lanes (every board state), and update the expected
  sets of the existing calls in those states (U5, § Checks between G1 and G6). Advance every other existing helper
  call and both guards to `G7`, so every check covers all retired names; the WP screen and pipeline screen calls then
  pass with both breadcrumb trails kept only through T013's #201 allowance (I5).
  Needs: T042. Paths: M `packages/mission-ui/test/**/sk-filter-toggle-group.test.ts`,
  `packages/mission-ui/test/**/sk-work-package-board.test.ts`, `packages/mission-ui/test/contrast.test.ts`,
  `packages/mission-ui/test/public-surface.test.ts`, `packages/mission-ui/test/ocelle-registration.test.ts`,
  `packages/mission-ui/test/retired-selectors.test.ts`, and every other `*.test.ts` file under
  `packages/mission-ui/test/` that calls the runtime helper.
- [ ] T044 [US5] Commit T043 alone; `red.sh 2 phase`; write and commit `reviews/phase-2/red-G7.md` as in T024.
  Needs: T043. Paths: A `specs/031-mission-ui-on-ocelle/reviews/phase-2/red-G7.md`.
- [ ] T045 [US2] Green: `sk-filter-toggle-group` renders `ocelle-segmented-choice joined` with one `ocelle-segment`
  per option and Ocelle's model; drop its row rounding CSS (E-14) and raw segmented buttons (E-01), leaving their
  grants in `stylelint.config.mjs` (E-14) and `eslint.config.mjs` for T056: the whole E-01 block, its raw-button
  exception and its `classOnly(['sk-segmented-choice'])` row alike, stays until T056 (L6; D11: of the existing
  exception entries, only the R4 allowlist changes in phase 2; `scripts/stylelint-exceptions.test.mjs` keeps passing
  until T055 flips its cases); update its `value` doc comment (FR-015); swap the board and lanes to
  `ocelle-workflow-board` (`label` from the heading text) and `ocelle-workflow-lane` (`label`, `count`,
  `count-label`); keep both breadcrumb trails' markup and intercepts (#201), with the WP crumb's button already
  `ocelle-button`, and remove `breadcrumbsSheet`, `segmentedChoiceSheet`, `workflowBoardSheet`, `workflowLaneSheet`;
  delete `src/library-sheets.ts` (FR-011, D12); delete no eslint `classOnly` override (E-02's board, lane and progress
  row and the E-01 row stay until T056, I4 = a, L6).
  Record each D13 row in § Listed changes (data-model.md Listed change fields as in T036) and the segmented-choice,
  board, lane and breadcrumbs rows. Regenerate the manifest; commit.
  Needs: T044. Paths: M `packages/mission-ui/src/elements/{sk-filter-toggle-group,sk-work-package-board,sk-work-package-screen,sk-pipeline-screen}/*.ts`;
  D `packages/mission-ui/src/library-sheets.ts`; M `specs/031-mission-ui-on-ocelle/contracts/ocelle-mapping.md`, `packages/mission-ui/custom-elements.json`,
  `packages/mission-shell/src/generated/elements.d.ts`.

### G8: mission-shell banner and refresh button, and the shell's own registration proofs (ARCH-003 a, C2 a)

The last group swaps the two library tags mission-shell renders itself and proves that mission-shell registers them
itself (FR-013, US4). It changes no mission-ui file and no mission-ui check (the `sk-notice` and `sk-button` names are
already retired at G1 and G2). The re-pointed full-shell tests (`banners`, `refresh`, `props`) mount the whole shell,
and `MissionShell.svelte:5` imports `@moes-media/mission-ui`, whose elements register `ocelle-notice` and
`ocelle-button` from G1 and G2 on; so they pass after the green whatever the two components import, and cannot prove
the shell's own registration. The shell static guard and the standalone registration test do, so they are in this
red (analysis C2 = a) with their support files and fixtures: both fail at the red, because the two components still
render `sk-notice` and `sk-button` and nothing outside mission-ui registers an `ocelle-*` tag, and G8's green turns
them green. Phase 3 keeps the shell retired-selector guard and the shell layering lint.

- [ ] T046 [P] [US4] Red: re-point every assertion and name on the two swapped elements in the three shell test files
  to the D5/D7 mapping (`contracts/ocelle-mapping.md`, the `sk-notice` and `sk-button` rows; analysis U6):
  - `packages/mission-shell/test/shell/banners.test.ts` keeps its contract rows (`ROWS`, tone and announce as the
    presentation contract states them) and asserts, per condition, one registered `ocelle-notice` (the `notices` query
    at `:53`) whose `tone` is the mapped value (D5: `attention` → `warning`, the others unchanged); whose host role is
    `status` for a polite row and `alert` for an assertive one, in place of the `announce` attribute check at `:60`
    (D5 moves politeness to the host role; `ocelle-notice`'s `announce` is a boolean); whose `heading` slot holds the
    title (`:61`); and whose default-slot text is the row's body, in place of the `message` property read at `:62`
    (`ocelle-notice` has no `message`; the body goes in the default slot, as in T025). Reword every `sk-notice` name in
    the file to `ocelle-notice`, the header comment (`:1`) and the assertion messages (`:57`, `:82`) included. The
    Retry queries at `:202` and `:224` name `ocelle-button` since G2 (T028).
  - `packages/mission-shell/test/shell/refresh.test.ts`: the `buttons` query (`:11`) becomes `:scope > ocelle-button`;
    the per-destination button test (`:27-37`) expects `variant` `quiet` and `size` `compact` in place of `ghost` and
    `sm` (`:33-34`; `ocelle-button` takes only `primary`/`secondary`/`quiet` and `default`/`compact`, and the mapping
    record maps ghost → `quiet`, sm → `compact`), keeps the `label` and slotted-text checks, and its name says "quiet
    compact" instead of "ghost small". The five `refresh: <name> has none` cases (`:40-45`) pass at the red once the
    query names `ocelle-button` (no element matches either way): they are declared regression checks in `red-G8.md`,
    kept from passing vacuously by the positive control `refresh: the button goes away with the destination`
    (`:72-78`), which fails at the red, as T028 paired the `banners.test.ts:202` negative case.
  - `packages/mission-shell/test/shell/props.test.ts:189`: the banner query names `ocelle-notice` (its `toContain`
    title assertions hold with the body in the default slot).
  After this red no `*.ts` file under `packages/mission-shell/test/` names a retired tag, comments and messages
  included, outside `test/support/retired-names.ts` and the planted fixtures, so the phase-3 retired-selector guard
  (T051) holds at its red. These tests may already fail at G7's green on the unswapped components (the
  `banners.test.ts:61` and `refresh.test.ts:35` failures, grouped under G8 in `load-baseline.md`, T009); the
  re-pointed assertions fail first at this red, on the `ocelle-*` queries, so they count by T024's rule. No test of
  this red imports `@ocelle/elements`, so the red needs no package (the workspace link comes with its first use, in
  T049).
  Needs: T045. Paths: M `packages/mission-shell/test/shell/banners.test.ts`,
  `packages/mission-shell/test/shell/refresh.test.ts`, `packages/mission-shell/test/shell/props.test.ts`.
- [ ] T047 [P] [US4] Red: the shell's own registration proofs (FR-013, US4, analysis C2 = a), with the support they
  need in the same red commit:
  - the static guard `packages/mission-shell/test/logic/ocelle-registration.test.ts` (Node `logic` project; over
    `src/**/*.svelte` and `src/**/*.ts`; the same rules as T018 with the full retired set `retiredThrough('G7')`; a
    minimum file count and named known files, `ui/ConnectionBanner.svelte` and `ui/RefreshButton.svelte` among them;
    rejects each planted fixture), with `packages/mission-shell/test/support/retired-names.ts` (copy of mission-ui's,
    D2) and the planted fixtures under `packages/mission-shell/test/fixtures/registration/` (one per rule; the
    retired-tag fixture is a `.svelte` file). It fails at this red by assertion on `ConnectionBanner.svelte` and
    `RefreshButton.svelte`, which render the retired `sk-notice` and `sk-button`; its planted-fixture rejections hold
    at the red and are declared regression checks in `red-G8.md`.
  - `packages/mission-shell/test/shell/standalone-registration.test.ts` (browser `unit` project), importing only the
    two `.svelte` components and the shell-local runtime helper `packages/mission-shell/test/shell/ocelle-registered.ts`
    (it imports nothing that reaches `@moes-media/mission-ui`, and not `@ocelle/elements`; never
    `test/shell/helpers.ts`), asserting `customElements.get('sk-mission-shell') === undefined` before and after
    mounting, then that the banner renders a registered `ocelle-notice` and the refresh button a registered
    `ocelle-button`, and the D5 observable (mapped tone, host role) (PLAN-SVELTE-1-003). It fails at this red by
    assertion: the components render `sk-notice` and `sk-button`, and nothing registers `ocelle-notice` or
    `ocelle-button` without mission-ui.
  Neither needs a package at the red: the guard reads raw source, and the standalone test mounts the components and
  queries by tag name.
  Needs: T045. Paths: A `packages/mission-shell/test/logic/ocelle-registration.test.ts`,
  `packages/mission-shell/test/support/retired-names.ts`, `packages/mission-shell/test/fixtures/registration/*`,
  `packages/mission-shell/test/shell/standalone-registration.test.ts`,
  `packages/mission-shell/test/shell/ocelle-registered.ts`.
- [ ] T048 [US4] Commit T046 and T047 alone, as one tests-only red commit (every path a `test_pathspec` path,
  ARCH-001); `red.sh 2 phase`; write and commit `reviews/phase-2/red-G8.md` as in T024 (`.Parent commit` G7's green,
  T045's commit; the failing tests include the re-pointed `banners`, `refresh` and `props` assertions, the static
  guard's real-source cases and the standalone test; the `refresh: <name> has none` cases and the static guard's
  planted-fixture rejections are declared regression checks; `retired-names.ts`, `ocelle-registered.ts` and the
  registration fixtures are listed as support).
  Needs: T046, T047. Paths: A `specs/031-mission-ui-on-ocelle/reviews/phase-2/red-G8.md`.
- [ ] T049 [US4] Green: add `"@ocelle/elements": "workspace:*"` to `packages/mission-shell/package.json` and the
  importer entry in `pnpm-lock.yaml` (`pnpm install`; no new external package); in `ConnectionBanner.svelte` and
  `RefreshButton.svelte` render `ocelle-notice` and `ocelle-button` with per-element imports
  (`import '@ocelle/elements/ocelle-notice.js';`, `import '@ocelle/elements/ocelle-button.js';`, D2; the root and
  `browser.js` are refused by T025's rule), the button with `variant="quiet"` and `size="compact"`, the notice's body
  in its default slot; add the shell's render-time tone and announce-to-host-role mapping (D5) in a
  new or existing module under `packages/mission-shell/src/ui/`, leaving the PRESENTATION table byte-identical (the
  line `reconnecting: { tone: 'attention', announce: 'polite' },`); update the mapping record's `sk-notice` and
  `sk-button` rows for the shell; regenerate the typings if a manifest input changed; extend `token-gaps.md` with any
  shell listed test. The re-pointed tests of T046, the shell static guard and the standalone test of T047 pass at this
  green. Change no `eslint.config.mjs` block (the layering extension is phase 3, T054). Commit
  (`feat(mission-shell): G8 …`).
  Needs: T048. Paths: M `packages/mission-shell/package.json`, `pnpm-lock.yaml`,
  `packages/mission-shell/src/ui/ConnectionBanner.svelte`, `packages/mission-shell/src/ui/RefreshButton.svelte`; A or
  M the shell's mapping module under `packages/mission-shell/src/ui/`; M
  `specs/031-mission-ui-on-ocelle/contracts/ocelle-mapping.md`, `specs/031-mission-ui-on-ocelle/token-gaps.md` (if a
  shell listed test), `packages/mission-shell/src/generated/elements.d.ts` (if changed).

### Phase-2 close

- [ ] T050 [US6] Complete `specs/031-mission-ui-on-ocelle/token-gaps.md` from the run at the phase head: each failing
  computed-value test as a listed test with every field (data-model.md Listed test: `Listed test.Test`, `.Assertion`,
  `.Property`, `.Token gap`, `.Run`, `.Handed to`) and the `Token gap record.Tests` of its `TG-NN`; no keyboard or
  accessibility test listed (D4); a failing test that cannot fill every field is fixed, not listed. Confirm every
  load-baseline failure, mission-ui's and mission-shell's (G8 included), is green or listed. Because T049 changes
  `pnpm-lock.yaml`, `tdd-check.sh 2` runs every suite at the phase head (`node`, `contract`, `cargo`, `mission-shell`,
  `mission-ui`), not only the two this list covers (analysis L14): a failing `node`, `contract` or `cargo` test there
  (for example the cargo flake #62; `tdd-check.sh` has no retry) is never listed; the reviewer records it and it goes
  to the operator's phase gate as usual. Run `pnpm lint`,
  `pnpm lint:styles`, `pnpm manifest:check`, `pnpm lint:no-io && pnpm test:no-io`,
  `node --test scripts/stylelint-exceptions.test.mjs` (passes unchanged: no stylelint grant and no eslint `classOnly`
  override changed in phase 2, D11, I1 = a, I4 = a), `node --test scripts/import-boundaries.test.mjs` and quickstart
  § 3, § 4 and the § 6 `outline` grep. Helper completeness (FR-014,
  SC-005): write `specs/031-mission-ui-on-ocelle/reviews/phase-2/helper-coverage.md` listing, for every Studio element
  tag of the manifest and each of its view states, the test file and test name that calls the runtime helper
  (`test/support/ocelle-registered.ts`) in light and dark, or `no ocelle-* tag rendered` for a state that renders
  none; give the reproducible search used (the test files importing the helper). Record too that every helper call and
  both guards pass `G7`: a search for `retiredThrough('G[1-6]')` and for helper calls passing a group other than `G7`
  gives no result (U5). A Studio element state that renders an `ocelle-*` tag and has no helper call, or a check below `G7`, blocks the
  phase: it goes back as a review finding to the group whose swap
  it covers and is never recorded as accepted. Commit (`docs(031): phase 2 token gaps and helper coverage`).
  Needs: T049. Paths: M `specs/031-mission-ui-on-ocelle/token-gaps.md`; A
  `specs/031-mission-ui-on-ocelle/reviews/phase-2/helper-coverage.md`.

---

## Phase 3: mission-shell retired-selector guard and layering (US4)

**Goal**: the shell's tests and logic layers are guarded. The two Svelte swaps, the shell static guard and the
standalone registration test landed in G8 (ARCH-003 a, analysis C2 = a); this phase adds the shell's retired-selector
guard over its tests and the shell layering lint that refuses every `@ocelle/elements` entry in `core/`,
`controller/` and `intents/` (D2).

**Independent test**: the `logic` retired-selector guard passes and rejects its planted fixture; the shell static
guard and `packages/mission-shell/test/shell/standalone-registration.test.ts` (G8) still pass; svelte-check, the
`unit` and `logic` projects pass (apart from D4-listed tests); `node --test scripts/import-boundaries.test.mjs`
passes with its layering cases and `pnpm lint` refuses `@ocelle/elements` and its entries in `core/`, `controller/`
and `intents/`; quickstart § 3 for mission-shell.

No scaffold: nothing that is not a test path precedes the red (ARCH-001). The guard's planted fixture goes in the red
commit (`packages/mission-shell/test/**` is a `test_pathspec` path); `test/support/retired-names.ts` is already there
from G8's red (T047). The retired-selector guard holds at the red, because G8's red (T046) already re-pointed and
reworded every retired name in the shell tests; the layering cases of T052 are the phase's failing tests
(`red-P3.md`, T053).

- [ ] T051 [P] [US4] Red: `packages/mission-shell/test/logic/retired-selectors.test.ts` (glob from `test/logic/` over
  `../**/*.ts`; the full retired set `retiredThrough('G7')` from `test/support/retired-names.ts`; exclusions by name
  as in T019, here `test/support/retired-names.ts` and `test/fixtures/retired-selectors/absence-assertion.ts`, the
  shell's retired-tag registration fixture being a `.svelte` file the guard does not read; fails if an excluded path
  matches no file; asserts a minimum file count; rejects its planted fixture read explicitly), with that fixture,
  `packages/mission-shell/test/fixtures/retired-selectors/absence-assertion.ts`, in the same red commit. It passes on
  the real tests at the red (T046 reworded every retired name) and rejects its planted fixture there: a regression
  check in `red-P3.md`.
  Needs: T050. Paths: A `packages/mission-shell/test/logic/retired-selectors.test.ts`,
  `packages/mission-shell/test/fixtures/retired-selectors/absence-assertion.ts`.
- [ ] T052 [P] [US4] Red: extend `scripts/import-boundaries.test.mjs` with the shell layering cases (D2, ARCH-002): a
  per-element entry (`@ocelle/elements/ocelle-notice.js`) imported in a file of each of `packages/mission-shell/src/core/`,
  `controller/` and `intents/` is refused with the layering message. These fail at this red: since G1 only the root and
  `browser.js` are refused there. Beside them, in the same three directories, the root import, `browser.js`, `svelte`
  and the fixture adapter stay refused, and in a shell `ui` file the per-element entry stays allowed (regression
  checks).
  Needs: T050. Paths: M `scripts/import-boundaries.test.mjs`.
- [ ] T053 [US4] Commit T051 and T052 alone, as one tests-only red commit; `red.sh 3 phase`; write
  `specs/031-mission-ui-on-ocelle/reviews/phase-3/red-P3.md` as in T024 (`.Group` `P3`, `.Parent commit` the phase-2
  head, T050's commit, `.Parent failures` the run of the same story suites at that commit; the failing tests are the
  T052 layering cases; the group's tests are T051 and T052, the retired-selector guard, its planted-fixture rejection
  and the T052 regression cases declared regression checks; the absence-assertion fixture listed as support) and
  commit it alone.
  Needs: T051, T052. Paths: A `specs/031-mission-ui-on-ocelle/reviews/phase-3/red-P3.md`.
- [ ] T054 [US4] Green: extend the shell layering block of `eslint.config.mjs` (`:481-497`) to refuse
  `@ocelle/elements/*` in `core/`, `controller/` and `intents/` with the layering message (D2), keeping the shared
  `@ocelle` constant of T025 and `SHELL_BOUNDARY_PATTERNS` spread in it, so no existing path or pattern is lost
  (ARCH-002). Run `node --test scripts/import-boundaries.test.mjs` and `pnpm lint`. Commit.
  Needs: T053. Paths: M `eslint.config.mjs`.

---

## Phase 4: records, exceptions, docs, bundle evidence (US1, US6)

**Goal**: every exception whose sunset this mission meets is retired or re-worded (FR-022, research § R7); lint
messages and READMEs describe Ocelle (FR-023, D12); the mapping record is complete (FR-021); the dormant gates' commands
are recorded on the phase head (FR-005, D10).

**Independent test**: `node --test scripts/stylelint-exceptions.test.mjs` passes with the flipped refusal cases;
`pnpm lint`, `pnpm lint:styles`, `pnpm lint:no-io && pnpm test:no-io` pass; quickstart § 5 and § 6 hold;
`contracts/ocelle-mapping.md` meets data-model.md's validation. At the phase head `tdd-check.sh 4` reports `pass`, or
`fail` with only D4-listed tests (T057's README edits select the `mission-ui` and `mission-shell` suites), ending by
the operator's phase gate (F3 a, analysis I6).

- [ ] T055 [US6] Red: in `scripts/stylelint-exceptions.test.mjs` flip each case that pins an entry this mission retires
  (research § R7: E-14, E-18 and its extension, E-21, E-22 where it names a swapped element, E-29, E-31 (a)-(d), E-34
  (a)-(d), E-37 detail-parts and panel-parts, E-40 page-badge clause, Ops G-7, Ops G-4, Ops G-6 where it styles the
  swapped empty state, E-12 metric clause) into a refusal case, after re-reading `stylelint.config.mjs`. Flip too each
  ESLint case that pins an override or entry this mission retires (research § R7, analysis I4 = a), after re-reading
  `eslint.config.mjs`: in `E-17: the class= overrides of the Work Package screen` the granted-prefix rows of
  `history-parts.ts` (`sk-event-timeline`), `facts-parts.ts` (`sk-facts`), `work-parts.ts` (`sk-facts`,
  `sk-progress`) and `state-parts.ts` (`sk-empty-state`, `sk-progress`), keeping `header-parts.ts` `sk-breadcrumbs`
  granted (re-worded with sunset #201) and the `there is no sk-breadcrumbs row for state-parts.ts` case as it is; in
  `E-26, E-27, E-29` the E-27 granted-prefix rows of `inspector-parts.ts`, `state-parts.ts` and `refusal-parts.ts`,
  and the E-29 raw pill button case (`E-29: the raw pill button passes in inspector-parts.ts only`); in
  `Drift ESLint overrides` the class rows of `table`, `detail` and `state`; in the projects screen's `class=` cases
  the `sk-progress` rows of `row-parts.ts` and `state-parts.ts` (WP06 ruling). Update each case's `ran` count to
  match. Every one of those grants and overrides is still in `stylelint.config.mjs` or `eslint.config.mjs` at this
  point (phase 2 changed none, D11), so each flipped case fails at this red. Commit alone; `red.sh 4 phase`.
  Needs: T054. Paths: M `scripts/stylelint-exceptions.test.mjs`.
- [ ] T056 [US6] Green: retire, re-word or keep the entries of research § R7 in `stylelint.config.mjs` and
  `eslint.config.mjs` that phase 2 left: the stylelint grants research § R7 retires (E-14, E-21, E-29, E-31 and the
  rest), the whole eslint E-01 block (raw-button exception and `classOnly(['sk-segmented-choice'])` row, L6), the
  E-29 raw pill button entry and every eslint `classOnly` override research § R7 retires (E-02, E-03 and E-17 parts,
  shell-parts progress, projects progress, the Drift families, E-27; I4 = a) are all retired here, none earlier, so
  T055's flipped cases pass (breadcrumb parts of E-03 and E-17
  re-worded with sunset #201; E-26, E-32, E-33, E-36, G-12, E-16, E-19 (b) kept); re-word the messages at
  `eslint-rules/index.mjs:29`, `:33` and `eslint.config.mjs:524` to name the Ocelle elements, keeping the leading `Raw
  <button>` and `class= is forbidden` text that `eslint.config.mjs:22,29` filter on; record the final list in
  `contracts/ocelle-mapping.md` § Exceptions, each kept entry stating why and naming a selector that still exists in
  its file (D11). Run eslint, stylelint, `pnpm test:no-io`. Commit.
  Needs: T055. Paths: M `stylelint.config.mjs`, `eslint.config.mjs`, `eslint-rules/index.mjs`,
  `specs/031-mission-ui-on-ocelle/contracts/ocelle-mapping.md`.
- [ ] T057 [P] [US6] Update `packages/mission-ui/README.md` (including the exception prose at `:215-228`) and
  `packages/mission-shell/README.md` (it still names `@spec-kitty`) to describe token loading through
  `@ocelle/tokens/tokens.css`, the registration rule of D2, and the mapping record (FR-023, D12).
  Needs: T054. Paths: M `packages/mission-ui/README.md`, `packages/mission-shell/README.md`.
- [ ] T058 [US6] Finish `contracts/ocelle-mapping.md` to data-model.md's validation (one entry per each of the 12
  elements and 9 families — data-model.md `Mapping record entry.Decision` set for every difference; § Events with one
  row per event every in-scope Ocelle element dispatches, each with data-model.md `Event decision.Event`,
  `Event decision.Studio use` (one of: re-dispatched as a named `sk-*` event, or not used) and
  `Event decision.Decision`; § Listed changes exactly the D13 rows; § Rewrite table rows per data-model.md
  `Rewrite row.New observable`; the icon-only inventory; gaps #201 and #202; § Hand-offs to #17, #9, #201, #202).
  Needs: T056. Paths: M `specs/031-mission-ui-on-ocelle/contracts/ocelle-mapping.md`.
- [ ] T059 [US1] On the phase head run and record in `specs/031-mission-ui-on-ocelle/reviews/phase-4/bundle-evidence.md`
  (D10; redacted): `pnpm build-storybook` (build and the hygiene scan of `storybook-static`), `pnpm typecheck`,
  `pnpm test`, `node --test scripts/stylelint-exceptions.test.mjs`, each with pass/fail counts and the listed tests;
  and the active gates `pnpm lint`, `pnpm lint:styles`, `pnpm manifest:check`, `pnpm lint:no-io && pnpm test:no-io`.
  Record the `visual` harness's Inter assertion hand-off to #17. Run quickstart § 1-§ 6, including its boundary checks
  against the mission's base commit (`reviews/phase-1/base.sha`), and record each command and its output:
  FR-024, `git diff --name-only <base>..HEAD -- .github/workflows/ci.yml gates/dormant.json contracts/ crates/
  vendor/ocelle/ scripts/hygiene/ .github/scripts/locked-fetch.mjs` gives no output (repository-root `contracts/`,
  not the feature's); SC-007, `git diff -U0 <base>..HEAD -- packages apps | grep -E '^\+.*--sk-[a-z0-9-]+\s*:'` gives
  no output (no `--sk-*` defined or re-defined), and
  `git diff --name-only --diff-filter=AR <base>..HEAD -- packages/mission-ui/src packages/mission-shell/src` lists
  only `packages/mission-ui/src/logic/ocelle-tone.ts` and the shell's mapping module of T049 (no new stand-in; the
  #202 static-row markup and the moved retry cell live in existing files, T039, L7). Any other output blocks. Commit.
  Needs: T056, T057, T058. Paths: A `specs/031-mission-ui-on-ocelle/reviews/phase-4/bundle-evidence.md`.

---

## Dependencies

- Step 0 (orchestrator) → Phase 1 → Phase 2 → Phase 3 → Phase 4; `base.sh N` refuses a phase while the previous one is
  incomplete.
- Within phase 1: T001 first; T002-T005 and T008 in parallel; T006 → T007 (one load commit) → T009, T010 → T011.
- Within phase 2: scaffold T016 → T017 → G1 (T012-T015 with the G1 reds, one red commit T024) → G2 → … → G7 → G8
  (T046 and T047 → T048, one red commit with `red-G8.md` → T049) → T050. Groups are sequential because each green
  rewrites shared files (`eslint.config.mjs`, the mapping record, the manifest) and later reds build on earlier swaps (the focus walk, the contrast test); G8 comes last so
  that the shell swaps land on the finished mission-ui and phase 2's head can be green apart from D4-listed tests
  (ARCH-003 a). Within a group, the red tasks marked [P] run in parallel; red commit → `red-G<n>.md` → green.
- Phase 3 needs the phase-2 swaps (the Retry `ocelle-button` re-point of T028, the G8 swaps and the G8 re-points of
  T046 already landed, and `test/support/retired-names.ts` from T047) and #203 (step 0): T051, T052 in parallel → T053
  (one red commit, `red-P3.md`) → T054.
- Phase 4: T055 → T056 → T058 → T059; T057 in parallel with T055-T058.

## Parallel examples

- Phase 1: T002, T003, T004, T005, T008 touch disjoint files.
- G1 red: T012-T015 and T018, T019, T020, T021, T022, T023 are separate files (one red commit, T024).
- G8 red: T046 (browser `unit` project) and T047 (static guard in the `logic` project, standalone test in the browser
  `unit` project) are separate files (one red commit, T048).
- Phase 3 red: T051 (logic project) and T052 (`node` suite).

## Implementation strategy

- **MVP = phase 1 + phase 2** (US1, US2, US3, US5, and US4's two swaps in G8): the mission-ui bundle builds and renders
  with Ocelle, and mission-shell renders the Ocelle notice and button it registers itself, unblocking 016, 017, 029
  and Storybook; G8 also lands the shell static guard and the standalone registration test that prove it (C2 = a).
  Phase 3 adds the shell's retired-selector guard and layering lint (US4); phase 4 the records and docs (US6).
- Phases 2, 3 and 4 end at the operator's phase gate if only D4-listed tests fail (F3 a; phase 4 because T057's README
  edits select the `mission-ui` and `mission-shell` suites, analysis I6); any other failure blocks. Phase 2's check runs
  every suite, `node`, `contract` and `cargo` included, because G8's green (T049) changes `pnpm-lock.yaml`, a shared
  input; a failure there (for example the cargo flake #62, with no retry) is such an other failure, recorded by the
  reviewer for the operator's phase gate (analysis L14).
- Every phase is implemented by `implementer-ivan` (`route.sh N`; no Lit or Svelte specialist has landed).
