# Implementation Plan: The Rules screens, a mosaic with one modal per rule

**Branch**: `claude/kiblet-rules-screens` | **Date**: 2026-12-30 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/030-kiblet-rules-screens/spec.md` (triage 030, #190, epic #187)

## Summary

A new package, `@ocelle/studio-rules` in `packages/studio-rules`, holds one public element, `studio-rules-screen`. It
gets all data through one property, `view`, and sends one `studio-` event per action. What the screen does is decided in
modules without a browser: a pure step function takes the state, an event and the data, and gives the next state, at
most one intent and a focus target. The element renders that state with `@ocelle/*` elements. The package has its own
manifest, stories, gallery page and tests, so it neither loads the older screens nor changes `packages/mission-shell`.
The manifest check gets a table of packages with the prefix each must use. One new, small CI gate runs the type check
and the tests of this package only. The story flow gets a suite of its own for the package, so that a failing browser
test counts as red here and no other mission needs a browser.

## Technical Context

**Language/Version**: TypeScript 5.9.3 (Lit decorators, as in `packages/mission-ui`), Node.js 22.22.2 ESM

**Primary Dependencies**: `lit` 3.3.3 and `@ocelle/elements|styles|tokens` (workspace), as mission-ui has them. For
tests the root's `vite` 7.3.6, `@playwright/test` 1.62.1 (its library part) and one new development dependency,
`axe-core` 4.14.1 (D9).

**Storage**: none. The screens do no input or output (FR-024).

**Testing**: `node --test` over `packages/studio-rules/test/**/*.test.mjs`: logic tests import the `.ts` modules
directly (Node removes the types), browser tests start Vite and Chromium (D7).

**Target Platform**: the desktop host's webview (WebKitGTK, WebView2, WKWebView). Tests run in Chromium only; this is a
known limit (research R7).

**Project Type**: UI package in a pnpm workspace, plus one check script and one CI gate.

**Performance Goals**: in CI the gate step takes at most 2.5 minutes and the proof leg, with its setup, at most 6, so
`all` stays under its 8 minutes (D10). A list of 200 tiles is shown without paging; no other goal is set.

**Constraints**: no file of FR-032 changes; only library elements for controls; project CSS is layout, plus the one
exception of D5; no password field; the interface words of FR-026.

**Scale/Scope**: one public element, 33 source modules without fixtures and stories, 119 stories, 12 intents, 6 phases.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I Screens perform no I/O | Data in through `view` and `status`, intents out as bubbling, composed events. Time and time zone come from the host. The no-I/O gate covers `packages/*/src` and so the new package. The copy handler (D5) writes only to the event of the person's own copy action. | Pass |
| II Host boundaries | No host, no adapter, no credential. The password stays with the desktop host (#188). | Pass |
| III Contracts | Nothing under `contracts/` and no Rust type changes. The events are new and no host uses them yet; #189 and #191 take them up. The view types live in the package. | Pass |
| IV Accessibility, keyboard, visual | Every view state has a story, held to a catalogue; every event and payload is asserted; axe, focus, announcement and keyboard tests (D7, D15, D16). **Pixel baselines are not part of this feature** (D11): the pinned image cannot run here and the `visual` gate is dormant. The exception ends when that gate returns. | Needs the operator's yes at the plan gate |
| V Design system | Only library elements for controls. One stylelint exception, two properties with pinned values, in one file, proven by two plants (D5). | Needs the operator's yes at the plan gate |
| VI Naming | Package `@ocelle/studio-rules`; element and events `studio-`. | Pass |
| VII Hygiene | Example data is made up; hidden characters are written as escapes; no machine path in the repository. | Pass |
| VIII Test-first | Each phase has a red commit. The package's tests run in a suite of their own, in which a failing browser test is usable red (D17, R2); phase 1 adds that suite, test-first in the `node` suite. No check that did not run is counted. | Pass |
| IX Review, operator decides | Reviewed per phase; five decisions of this plan are listed for the operator below. | Pass |
| X Commits | Signed off, conventional. | Pass |

Re-check after squad round 1: rows IV, V, VIII and IX say more; no status changed.

### Decisions the plan gate asks the operator for

1. **A small CI gate of its own for these screens** (D10), which downloads the browser that Playwright pins. Only the
   browser's revision is pinned; its bytes are not checked. A swapped file would not be noticed. The job can only read
   this public repository and has no secret. The operator accepted this on 2026-12-30 if the gate is added.
2. **No pixel comparison yet** (D11), until the `visual` gate returns. Pictures are made for the operator and layout is
   tested by measuring.
3. **One styling exception** (D5, E-47): the literal text of rules keeps its spaces and line breaks and wraps long
   words. The library has no style for this. The exception ends when it does.
4. **A suite of its own in the story flow, with one narrow exception** (D17). Two optional packages that are not
   installed, `bufferutil` and `fsevents`, do not make a failing test unusable, but only in this suite and only when
   Playwright's or Vite's own bundle asks for them. The rule of specs/014 (R1-02) stays as it is for every other suite.
5. **A change of `classes.json`** (D18): the `lit` review lens covers the new package, and `frontend` leaves it out.

Decisions 4 and 5 change the flow that decides what counts as evidence. The changed files are:

| Canonical file under `tooling/speckit/` | Change | Installed copy that must stay the same |
|---|---|---|
| `bin/story-suites.mjs` | the suite `studio-rules`: what selects it, its rule for a missing module | none |
| `bin/story-test.sh` | the suite, its files, its variable for the hook | none |
| `bin/story-missing-hook.mjs` | the exception, active only with that variable | none |
| `governance/classes.json` | `area_paths` and the text of `lit` | none |
| `architecture-review.md` | the package as a unit | none |
| `extensions/story/story-config.yml` | comment: five suites and what selects them | `.specify/extensions/story/story-config.yml` |
| `extensions/story/scripts/tdd-check.sh` | comment: the suites that the missing-module rule covers | `.specify/extensions/story/scripts/tdd-check.sh` |
| `extensions/squad/commands/speckit.squad.lens.md` | `lit` names both packages | `.specify/extensions/squad/commands/speckit.squad.lens.md` and `.specify/extensions/squad/.specify-dev/agent-commands/claude/speckit-squad-lens/SKILL.md` |
| `test/story-suites.test.mjs`, `test/story-test-exit.test.mjs`, `test/story-test-fixtures.test.mjs`, `test/review-plan-phase.test.mjs` | the tests of the above | none |

`tooling/speckit/install.sh` writes the installed copies and `sync-check.mjs` compares them. Two agent files name the
packages too and are edited by hand: `.claude/agents/triage-tara.md` and `.claude/skills/ocelle-land/SKILL.md`.

## Design decisions

**D1 Own package, one public element (Q1 a, Q2).** `packages/studio-rules` has its own `package.json`, entry, manifest
and tests. `scripts/typings.mjs` reads only the manifest of mission-ui, so nothing is generated into the shell
(measured, R1). `src/index.ts` exports the element, the view types, the event types and `waitingCount`. No other package
depends on it in this feature.

Inside, the parts of the screen are functions that return templates, not elements of their own. All of it is in one
shadow root. This has three effects: no internal events, so the manifest lists only the intents of FR-013; labels and
descriptions can point to each other; and the copy handler sees one tree.

**D2 The behaviour is a pure step function.** `src/logic/session.ts` exports `step(session, event, { status, view }) → {
session, intent, focus }`. `intent` is one intent or `null`. The element calls it when `view` or `status` changes and
for each action of the person. It holds the open modal, the state that the person has seen, what is on its way, drafts
and messages ([data-model.md](data-model.md), "Session"). Rules that protect a yes are in this one place and are tested
without a browser: FR-013 to FR-018, FR-020, FR-022, FR-034, FR-037, FR-038, FR-040.

An action takes its facts from `session.shown`, the data of the last render, never from `view`. So a press in the same
moment as a change names what was on the screen. A press marks the item as "on its way" before the event is sent, so
two quick presses send one intent. A yes to a rule also carries the numbers of the details and the preview that were
shown (FR-013), so a host with newer data can tell which state the yes was for.

**D3 What the host supplies.** `view` holds the lists, the details that were read, the public previews and the newest
result for each item (data-model.md). Results, details and previews carry `order`, a number from one counter of the
host. A detail or preview takes its number when its read *starts*, a result when it is supplied. A changed public flag
gives a preview a new number too (contracts/intents.md, host duty 1). The screen needs it for three questions: is this
result new to me, was this data read after the loss (US3-4), and which state was shown. A read that began before the
answer therefore never brings an action back, also if it arrives late. Two equal refusals in a row are two results.

**D4 Differences are compared in one function.** What was shown and what the person agreed to go on with are
*snapshots*: the details, the public preview that the yes needs with the public flag of each project in it
and of the rule's own project (`publicNow`), and for a form the chosen project with its public flag. `sameItem(a, b)` compares two snapshots with
everything in them. It sorts kinds, files and the named hidden fields first and ignores `order` (FR-017). A preview
that is missing, being read or could not be read is no difference: it blocks the yes by a row of its own, which offers
to read it again unless it is being read. Any other difference counts, also one the screen does not know. It is used
for the item modal, the public-projects modal and forms. Each has a test in which only the preview, or only a public
flag, changes: a private project that becomes public while a modal is open withholds the yes, although the preview
stays the same.

**D5 Literal text.** `src/logic/hidden.ts` splits a text into pieces: plain text, hidden character, row of spaces, tabs
(data-model.md, "Hidden characters"). `exactText()` renders each piece as a Lit text binding, which can never become
markup, inside `<span data-exact dir="auto">`, which also isolates the text from what is around it. The active eslint
gate refuses `class=` in templates, so styles select `[data-exact]`. After a hidden character follows a mark: an
`ocelle-pill-tag` with its name, such as "zero-width space". Marks are ordinary text for a screen reader. The original
character stays in the page before its mark.

- *Direction.* Each raw hidden character is alone in `<span data-hidden>` with `display: inline-block`. This box is
  atomic for the direction rules, so U+202E, U+2066 or a stray U+2069 cannot reorder the text, move the mark or reach a
  neighbour. Each mark has `dir="ltr"`, so `dir="auto"` skips its English words and a right-to-left rule that begins
  with a hidden character stays right-to-left. Both were probed (R4). Browser tests measure the place of each character
  and mark for U+202E, U+2066 and a stray U+2069 with a neighbour outside the text, and the direction of such a rule.
- *Copying.* One `copy` listener on the shadow root takes the selected range, removes the marks and puts the rest on the
  clipboard. It acts only if the selection touches `[data-exact]`, and never on an event from a form field: there the
  document's selection is empty of text and the browser's own copy is right. A probe with the boxes gave back every
  character unchanged (R4). Without the listener, browsers replace no-break spaces and copy the marks. Browser tests
  copy from a rule text, from `ocelle-form-textarea` and from `ocelle-form-input`.
- *Style.* `[data-exact]` needs `white-space: pre-wrap` and `overflow-wrap: anywhere`. Both are outside the layout list
  of stylelint. A new exception, `E-47`, allows exactly these two with exactly these values in
  `studio-rules-screen/exact-text.ts` and nowhere else (E-46 was used and withdrawn, so its number stays unused). Two
  plants in the stylelint gate prove that it is narrow: the same two lines in another file of the folder, and
  `white-space: nowrap` in `exact-text.ts`. The exception ends when the library has a literal-text style; the gap is
  recorded (D12).
- *Places without elements.* Accessible names, dialog titles and field labels take plain strings. `plainText()` gives
  the same text with each mark in brackets in place of the character. Rule texts are never used as a label, except in a
  tile, where the rule text is the title that everybody sees.
- *Tiles.* The shortened text is in the default slot, with `exactText()`; `label` is `plainText()` of the same shortened
  text; the place, the date and the words "Shortened. Open it to read everything." are in `description`, the tags in
  `tags`. In a tile the words of a mark are in brackets, as in the name. Without this axe reports that name and visible
  text differ (R4). A test reads the name in the accessibility tree for an ordinary and for a hidden character.
- *Shortening.* A text of more than 280 UTF-16 units is cut, with an ellipsis. A plain piece is cut inside, at the last
  grapheme boundary (`Intl.Segmenter`) at or before 280. A hidden, spaces or tabs piece is never split; if it crosses
  the limit, it is left out. Tests: plain text of 10,000 characters, one long word, an emoji sequence across the limit.

**D6 The library elements used.** `ocelle-tabs|tab|tab-panel`, `ocelle-action-row` (`layout="card"`), `ocelle-dialog`,
`ocelle-facts|fact`, `ocelle-notice`, `ocelle-pill-tag`, `ocelle-button`, `ocelle-form-input|select|textarea`,
`ocelle-segmented-choice|segment`, `ocelle-disclosure`, `ocelle-empty-state`, `ocelle-page-header`, `ocelle-progress`.

- *The mosaic* is a CSS grid. It has three columns at 1280 pixels, two at 900 and one at 390, by the width of its own
  container. A high-priority tile spans two columns where there are two or three. The tracks are written out one by one,
  because the data-driven gate refuses `repeat(3, …)` (R6). It uses source order and never `order` or dense packing, so
  reading, tab and visual order are the same (FR-003). Tiles are in a keyed `repeat`, by rule or question.
- *One dialog.* One `ocelle-dialog` is in the page at a time: a confirmation and the public-projects question replace
  the content of the modal, they do not stack. The dialog stays rendered while it closes (D16).
- *Form fields.* The text and the reason use `ocelle-form-textarea`: a single-line field drops line breaks. Text fields
  turn carriage returns into line feeds, so the draft keeps the original until the person edits that field
  (data-model.md, "Drafts").
- *Kinds of work and files* are inside an `ocelle-disclosure`, as in RUL-09. The kinds of the chosen project are
  interactive `ocelle-pill-tag` toggles in a `role="group"` that is named by its visible label and described by its
  error text. Chosen kinds that do not fit stay as pressed toggles and are named in that text until the person switches
  them off. For all projects, kinds are written freely, one per line, in an `ocelle-form-textarea`; so are files in
  every case. A test covers the group's name, its error and the focus. The missing multiple choice is a recorded gap
  (D12).

**D7 One way to show and to test.** Stories are plain CSF modules (`*.stories.ts`) with typed arguments. `gallery/` is
a small Vite page that lists them and shows one by its address (`?story=…&theme=…`). Pictures for the operator, the
browser tests and a person who wants to look all use this page. Below the story it lists the `studio-` events that were
sent, with their content.

- *Steps.* `status` and `view` alone show only the first tab with everything closed. A story may therefore have ordered
  `steps`: `press` a control by its visible words, `fill` a field by its label, or `supply` the next `status` and
  `view`. The gallery runs them through the public surface, as a person and a host would. A `press` must match exactly
  one visible and enabled control. The page then says `ready` or `failed` with the step; a failed step fails the test.
  A test can also `supply` data of its own to the page, for conditions that have no story.
- *Catalogue.* [contracts/story-catalogue.md](contracts/story-catalogue.md) has one row for each state and fixture of
  FR-029, with its phase and the words that must be visible. `every-story.test.mjs` holds the same rows and the expected
  number. It fails if a row has no story, a story has no row, or the number differs, so an empty list fails. Each phase
  adds its own rows. At the end of phase 5 a fixed list of the acceptance scenarios with each of their states,
  the fixtures of FR-029, the refusals of FR-020, the states of FR-021 and the Edge Cases names the rows that show each
  one, or why it has none.
- `test/logic/*.test.mjs` import `.ts` modules directly. Those modules use only syntax that Node can strip; the
  package's `tsconfig.json` enforces it (`erasableSyntaxOnly`) and allows `.ts` in relative imports.
- `test/browser/*.test.mjs` use `test/support/gallery.mjs`: start Vite on a free port of `127.0.0.1`, start Chromium,
  collect page errors, close both. Any page error or console error fails the test.
- The browser is, in this order: the path in `STUDIO_CHROMIUM`; Playwright's own; `chromium` in
  `PLAYWRIGHT_BROWSERS_PATH`. If none starts, the test fails and says why. It never skips. The version that ran is
  printed.
- *Every story*, in light and dark: wait for `ready`, assert the row's visible words, run axe, measure at 1280, 900 and
  390 pixels (FR-028, SC-005, SC-006).
- *axe* runs its default rules plus `target-size`, which is off by default. Results that axe calls "incomplete" are
  printed with rule and story. A self-test page with a target that is too small must be reported.
- *Measuring.* For the document and for each element that can scroll sideways (`overflow-x` is `auto` or `scroll`), in
  all open shadow roots, `scrollWidth` must not be greater than `clientWidth`. This includes the body of an open dialog,
  which scrolls inside and so hides a row that is too wide from a check of the window. A self-test page with such a row
  in an open dialog must be reported.
- *Layout.* `layout.test.mjs` reads the boxes of the tiles: three, two and one columns at 1280, 900 and 390, the span of
  a high-priority tile, and the order on the page. A squeezed grid is never wider than the window, so only this test
  sees it.
- *320 × 256 pixels* (400 % zoom): `reflow.test.mjs` opens the mosaic, the longest modal (`fixture-very-long-text`) and
  the form at this size. Nothing scrolls sideways, and Tab reaches every action, whose whole box is then in view.

Commands: `pnpm --filter @ocelle/studio-rules check` (types, logic, layout, other browser tests; stops at the first that
fails), `… test:logic`, `… test:browser`, `… gallery`.

**D8 The manifest check knows two packages.** `scripts/check-manifest.mjs` takes its packages from a table: directory,
package name and prefix (`packages/mission-ui` → `sk-`, `packages/studio-rules` → `studio-`). Each package's manifest is
made again and compared on its own. An event name must start with its package's prefix. A dispatch in a listed package
must be declared in that package's own manifest; in any other package it must be declared in mission-ui's, as today. The
rules that need no TypeScript are moved to `scripts/manifest-rules.mjs`, so they have fast tests that the hygiene gate
runs. The scan of the sources needs TypeScript, which that gate does not install; plants prove it. See
[contracts/manifest-check.md](contracts/manifest-check.md).

**D9 axe-core.** The accessibility check needs it, and it is not in the lockfile. Version 4.14.1 is 44 days old (the
minimum is 14), has no dependencies and no install script, and its licence is MPL-2.0. It is used only in tests and not
shipped, and it is not changed. The alternative, writing accessibility checks by hand, would test less.

**D10 One new CI gate, `studio-rules`.** Its command is `pnpm --filter @ocelle/studio-rules check`. It follows the rules
of `docs/ci.md`: a job with that id, a plant directory, an entry in the proof matrix, `all.needs` and the proof-record
schema. `scripts/gate-proof/gate-proof.test.mjs` holds the exact list of active gates; it is changed first and is the
red test of the gate. The three plants are a type error, a comparison that ignores a changed state (logic) and a mosaic
that keeps three columns at every width (layout). Their tokens are texts that only a failing assertion prints, because a
passing run prints the names of its tests. `gate-proof.mjs leg --gate studio-rules` must pass locally before phase 6
ends.

The browser is installed by a separate step before the gate step,
`pnpm exec playwright install --only-shell chromium`: the revision is fixed by the pinned Playwright version, the bytes
are not checked. `docs/ci.md` says so. The proof leg gets the same step, only for this gate.

*Time.* `check` is timed locally at the end of phases 3 and 5, and the whole leg in phase 6. The timeouts are about
twice the measured times, corrected after the first run in CI. If the goal is missed, these are cut, in this order: open
stories one after another in one page instead of loading the page again (done in phase 3); run up to six test files side
by side, before the red tests of phase 5, because phase 4 needs 144 to 149 s of the 150 and most of it is waiting; run
light and dark side by side. No story,
theme, width or axe rule is left out; if that is not enough, the operator is asked. See
[contracts/ci-gate.md](contracts/ci-gate.md) and R5 for the other ways.

**D11 The look.** No pixel baseline is made: baselines must come from the pinned image (`scripts/visual.sh`), which
cannot run in this environment, and the `visual` gate is dormant until the older screens move to Ocelle
(`gates/dormant.json`, #9 to #14). Instead, the browser tests measure what can break (columns, spans, order, overflow,
overlap at 200 % text), and the operator sees pictures in light, dark and at 390 pixels next to the mockups (SC-008).
The report says "pixel comparison: not run".

*End of this exception.* The shared Storybook loads only the two older packages, so the returning gate would be green
without one Rules story. The pull request that re-activates `visual` therefore adds the stories of
`packages/studio-rules` to Storybook, runs their steps there, and adds width tags and baselines from the pinned image.
`docs/ci.md` records this condition with the new gate.

**D12 Component gaps.** `docs/design/rules/component-gaps.md` lists each gap of the spec, with the missing multiple
choice, plus the literal-text style of D5 and the room between the focus frame and a line of text (used instead: a
negative margin with a token of the library; the line moves by one pixel): what is missing, what is used instead, which screen shows it. It is handed to
the design library by the operator. No issue is opened from here. `docs/design/rules/README.md` links this record,
refers to it for the larger tile, and states that the password is typed in a window of the desktop host (#188) instead
of calling that an open decision.

**D13 Words.** All interface sentences are in `src/defaults/words.ts`. `defaults/` is the place that the data-driven
gate already sets aside for vocabulary; a test reads this file and refuses the words that FR-026 excludes. State names
in the code avoid the words that this gate reserves for missions (`approved`, `done`, `failed`, `unknown`, …): items are
`proposal`, `rule` and `question`; an answer is `stored`, not "done", and says `yes: boolean`.

**D14 Notes of the last spec check.** SPEC-3-01: FR-040 is tested with a version for a public project, and with one for
all projects that is changed to one private project, where no later question follows. SPEC-3-02: an answer that is on
its way keeps its message when the sign-in ends for another reason, as US7-4 says for "offline"; no answer is offered in
either case.

**D15 Announcements.** `ocelle-notice` is silent unless it has `announce`. These states use it:

| Where | Announced |
|---|---|
| In the open modal or form | on its way, proof needed, proof not given, each refusal, lost, not saved, could not check, "it changed", it no longer waits, details could not be read, a loss turned out not to be stored, the check of a save is going on, it is being read again, the public preview is being read, could not be read or is not here yet, public projects have the rule already or none needs this yes (row 10a), Studio does not know the project any more (row 11a), Kiblet does not answer, sign-in ended |
| Above the tabs | the short message after success, the messages of US3-7 to US3-9, "may be out of date" |
| The whole screen | reading, offline, reading failed, sign-in ended |

Each state gets a new notice element, keyed by the `order` of its result, detail or preview, or by the change of
`status`. The library announces a new element also if its words are the same, but not the same element with the same
words, so a second equal refusal is heard. A state is announced once, in one place; one that arrives while another modal
is open is announced when that modal closes. Browser tests read the live region for each row, for two equal refusals and
for a result after closing.

**D16 Focus.** `step` names the target; the element moves the focus. data-model.md has two tables, one for closing and
one for changes while the modal or the screen stays, and each row has a browser test.

- *Closing.* The element sets `open` to false and keeps the dialog rendered. The library first gives the focus back to
  the opener. On `ocelle-dialog-close`, after its own update, the element moves it to the target. The tests of these
  rows run with and without reduced motion.
- *Staying.* A control that has the focus is never removed or disabled without a move to the target in the same update.
  Each modal and each state of the screen begins with a *start line*, `<div data-start tabindex="-1">`, which names the
  item or the state. It is the target when no better one exists. No test may end with the focus on `body`.

**D17 A suite of its own in the story flow.** `studio-rules` runs every `*.test.mjs` under `packages/studio-rules/`, and
the `node` suite no longer does. It is selected by a change of the package, of `vendor/ocelle/**`, `pnpm-lock.yaml`,
`pnpm-workspace.yaml`, `tsconfig.base.json` or `.nvmrc`. Other shared inputs, such as the root `package.json`,
`contracts/` or `tooling/speckit/`, do not select it. So a mission needs a Chromium only if it changes something this
package is built from; a changed dependency version always changes the lockfile. The exception for `bufferutil` and
`fsevents` is part of this suite only. See [contracts/story-suite.md](contracts/story-suite.md) and R2.

**D18 Review lenses.** In `classes.json`, `packages/studio-rules/**` joins the patterns of `lit` and is excluded from
`frontend`, and the text of `lit` names both packages. Otherwise the approved `lit` lens would be dropped for all these
phases. A test in `review-plan-phase.test.mjs` shows that a change of only this package gives `lit` and not `frontend`.

## Phases

The order of the commits in a phase is: scaffold, red (tests only), green, then an independent review. The scaffold
commit holds what a test needs to load but what is not a test file for the flow: `package.json`, the lockfile, stubs,
`test/support/`, the gallery page and its self-test pages. A later change to one of these goes into the scaffold commit
of that phase, never into the red commit, which the flow would refuse. There is no Rust test and no inline test.

| Phase | Content | Requirements |
|---|---|---|
| 1 Flow | The suite `studio-rules` with its exception, the `lit` lens, their docs and installed copies. No package yet; its tests run in the `node` suite | FR-031; US8-4, US8-5 |
| 2 Foundation | Package, types, gallery with steps, test support, self-tests; manifest check with plants; hidden characters, literal text, copying, style exception with plants; dates; words | FR-007 to FR-012, FR-024, FR-030 to FR-033; US8 |
| 3 Read and answer | Mosaic with three tabs; modal of a waiting rule with everything a yes covers; approve, reject; differences; on its way, stored; loading, offline, sign-in ended; focus and announcements of these | FR-001 to FR-006, FR-013 to FR-017, FR-027, FR-034, FR-039, FR-040; US1, US2, US7 |
| 4 When it does not go as planned, approved rules | All answer states, refusals, results after closing; approved rules, stop, public projects | FR-009, FR-015, FR-017 to FR-020, FR-035 to FR-037; US3, US4 |
| 5 Forms and questions | Add and change, kinds and files, save states, drafts, field problems; questions; the check that the catalogue is complete | FR-009, FR-021 to FR-023, FR-029, FR-036, FR-038; US5, US6 |
| 6 Proof | CI gate with plants and its local proof leg; the operator's answers to the pictures are there; keyboard-only path; 320 × 256, text zoom, forced colours, reduced motion; gap record; docs; SC-009 recorded | FR-025 to FR-028, FR-031; SC-001 to SC-009 |

Phase 1 comes first because the flow judges a red commit with the tooling that is already committed: a browser test in
the same phase as the exception could not be recorded as red. Phases 2 to 6 have tests of their own in the new suite.

The operator gets pictures at the end of phases 3, 4 and 5, each in light, dark and at 390 pixels, so corrections come
before phase 6 (SC-008). Each answer is recorded in `reviews/pictures.md`, with the operator's id, the time and the
commit that was shown; the first task of phase 6 checks it.

## Project Structure

### Documentation (this feature)

```text
specs/030-kiblet-rules-screens/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── contracts/intents.md          # the events and their exact content
├── contracts/manifest-check.md   # what the manifest check accepts and refuses
├── contracts/ci-gate.md          # the new gate, its plants and its proof entry
├── contracts/story-suite.md      # the flow's suite for this package and its one exception
├── contracts/story-catalogue.md  # one row per story: state, phase, visible words
├── approvals.md, checklists/, triage.ref
├── reviews/                      # with pictures.md, the operator's answers to the pictures
└── tasks.md                      # made after the plan gate
```

### Source Code (repository root)

```text
packages/studio-rules/
├── package.json, tsconfig.json, README.md
├── custom-elements-manifest.config.mjs, custom-elements.json
├── gallery/                      # index.html, main.ts, steps.ts, vite.config.ts, self-tests/
├── src/
│   ├── index.ts
│   ├── types.ts                  # view types and intents
│   ├── defaults/words.ts
│   ├── logic/                    # hidden, dates, count, differences, publicreach; the step function: session, with state, modal, offers
    │                             # (what a modal offers and describes), arrival, results, messages, tocome and known (what
    │                             # stays known); the form: form (the draft), formstep (its actions), saves (its results)
│   │                             # (actions), state, offers, messages, results, modal, arrival (new data)
│   │                             # and tocome: what may still be said of something to come
│   └── elements/studio-rules-screen/
│       ├── studio-rules-screen.ts    # the element (@screen), the only place that sends events
│       ├── exact-text.ts             # literal text, marks, copying; the one style exception
│       ├── mosaic-layout.ts          # the grid of the mosaic
│       ├── mosaic-parts.ts, proposal-parts.ts, rule-parts.ts, public-parts.ts,
│       │   question-parts.ts, form-parts.ts, state-parts.ts
│       ├── content-parts.ts          # what the modals show of a rule or a preview, with the warnings
│       ├── answer-parts.ts           # the state of the item and of the last answer, and the actions
│       ├── fixtures.ts
│       └── *.stories.ts
└── test/
    ├── logic/*.test.mjs
    ├── browser/*.test.mjs
    └── support/gallery.mjs

scripts/check-manifest.mjs, scripts/manifest-rules.mjs, scripts/manifest-rules.test.mjs
scripts/gate-proof/gate-proof.test.mjs                    # the list of active gates
gates/plants/manifest/, gates/plants/stylelint/, gates/plants/studio-rules/
.github/workflows/ci.yml                                  # one job, one matrix entry, all.needs
kitty-specs/storybook-scaffold-01M3SYDA/contracts/gate-proof-record.schema.json   # the gate's name in the enum
stylelint.config.mjs                                      # exception E-47
package.json, pnpm-lock.yaml                              # axe-core, script names, test list
tooling/speckit/, .specify/extensions/                    # exactly the files listed under "Decisions" above
.claude/agents/triage-tara.md, .claude/skills/ocelle-land/SKILL.md   # name the package
README.md                                                 # gates, screen contract, manifest, "Add an element"
docs/ci.md                                                # gate, budget, browser download, visual condition, lit pin
docs/development-workflow.md                              # suites, lenses, units, known limitations
docs/design/rules/component-gaps.md, docs/design/rules/README.md
```

**Structure Decision**: a new package under `packages/`. It is a package-structure decision and not an architectural
change in the sense of principle II: no responsibility moves between screen, shell, host and core. Nothing under
`crates/`, `apps/desktop`, `apps/dashboard`, `packages/mission-shell`, `packages/mission-ui` or a Cargo file changes.
SC-009 is a fact about this branch, so it is not a committed test: at the final commit the command of `quickstart.md` is
run once, and its output and the commit are recorded in the evidence of phase 6.

**Docs.** `README.md` and `docs/development-workflow.md` give the prefix and the manifest for each package. `docs/ci.md`
§ Vendored packages names this package in the rule that all lit pins move together with the vendored copy; otherwise the
next re-vendoring would leave two copies of lit.

## Risks

| Risk | Answer |
|---|---|
| The flow's rule for missing packages gets weaker | The exception has two names, two importers and one suite; tests show both directions (contracts/story-suite.md) |
| The manifest check gets weaker | Five plants, one for each wrong example of US8-2; the old plants stay |
| The session logic grows hard to follow | It is one pure function with tables of states in data-model.md; each row and each combination with a refusal has a test |
| Browser tests are unstable | No fixed waits; one browser per file; animations off through reduced motion except where it is tested |
| CI cannot fetch the browser | The job fails and says so; it is not skipped. One new outside host for CI: Playwright's download host |
| The proof leg gets too slow | Timed at the end of phases 3 and 5; D10 says what is cut |
| Chromium passes and the desktop's webview differs | Named as a limit (R7); #191 tests in the real host |

## Complexity Tracking

The last task puts these four exceptions, with scope, reason and end, into its report for the text of the pull request.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Style exception E-47 (V), until the library has a literal-text style | Spaces, line breaks and long words of a rule must be visible (FR-007, FR-011) | Library styles either lose spaces or add a filled box; replacing spaces by other characters changes the text |
| No pixel baselines (IV), until the `visual` gate returns; that pull request adds these stories (D11) | They cannot be made here in the pinned image | Baselines from another browser would fail or mean nothing in CI |
| Exception for two packages in the story flow (VIII), only in the suite `studio-rules` and for two importers, until Playwright and Vite no longer try them | Without it no failing browser test is usable red (R2) | Changing the rule for all suites touches decision R1-02 of specs/014; no recorded red for browser tests would break US8-4 |
| Unchecked bytes of the CI browser (supply chain), until Playwright offers a checksum or another way is chosen | Playwright pins only the revision | A recorded hash changes with each Playwright bump and cannot be made here; the operator accepted the rest risk |
