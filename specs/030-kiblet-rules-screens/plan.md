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
and the tests of this package only.

## Technical Context

**Language/Version**: TypeScript 5.9.3 (Lit decorators, as in `packages/mission-ui`), Node.js 22.22.2 ESM

**Primary Dependencies**: `lit` 3.3.3 and `@ocelle/elements|styles|tokens` (workspace), as mission-ui has them. For tests
the root's `vite` 7.3.6, `@playwright/test` 1.62.1 (its library part) and one new development dependency, `axe-core`
4.14.1 (D9).

**Storage**: none. The screens do no input or output (FR-024).

**Testing**: `node --test` over `packages/studio-rules/test/**/*.test.mjs`: logic tests import the `.ts` modules
directly (Node removes the types), browser tests start Vite and Chromium (D7).

**Target Platform**: the desktop host's webview (WebKitGTK, WebView2, WKWebView). Tests run in Chromium only; this is a
known limit (research R7).

**Project Type**: UI package in a pnpm workspace, plus one check script and one CI gate.

**Performance Goals**: the new gate stays under 3 minutes and its proof leg under 8 (D10). A list of 200 tiles is shown
without paging; no other goal is set.

**Constraints**: no file of FR-032 changes; only library elements for controls; project CSS is layout, plus the one
exception of D5; no password field; the interface words of FR-026.

**Scale/Scope**: one public element, about 12 source modules, about 60 stories, 12 intents, 5 phases.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I Screens perform no I/O | Data in through `view` and `status`, intents out as bubbling, composed events. Time and time zone come from the host. The no-I/O gate covers `packages/*/src` and so the new package. The copy handler (D5) writes only to the event of the person's own copy action. | Pass |
| II Host boundaries | No host, no adapter, no credential. The password stays with the desktop host (#188). | Pass |
| III Contracts | Nothing under `contracts/` and no Rust type changes. The events are new and no host uses them yet; #189 and #191 take them up. The view types live in the package. | Pass |
| IV Accessibility, keyboard, visual | Every view state has a story; every event and payload is asserted; axe and keyboard tests. **Pixel baselines are not part of this feature** (D11): the pinned image cannot run here and the `visual` gate is dormant. | Needs the operator's yes at the plan gate |
| V Design system | Only library elements for controls. One stylelint exception, two properties with pinned values, in one file (D5). | Needs the operator's yes at the plan gate |
| VI Naming | Package `@ocelle/studio-rules`; element and events `studio-`. | Pass |
| VII Hygiene | Example data is made up; hidden characters are written as escapes; no machine path in the repository. | Pass |
| VIII Test-first | Each phase starts with a red commit in the `node` suite, which already covers `*.test.mjs` everywhere (R2). No check that did not run is counted. | Pass |
| IX Review, operator decides | Reviewed per phase; three decisions of this plan are listed for the operator below. | Pass |
| X Commits | Signed off, conventional. | Pass |

Re-check after Phase 1 design: no row changed.

### Decisions the plan gate asks the operator for

1. **A small CI gate of its own for these screens** (D10), which downloads the browser that Playwright pins.
2. **No pixel comparison yet** (D11). Pictures are made for the operator and layout is tested by measuring.
3. **One styling exception** (D5): the literal text of rules keeps its spaces and line breaks and wraps long words. The
   library has no style for this. The exception ends when it does.

## Design decisions

**D1 Own package, one public element (Q1 a, Q2).** `packages/studio-rules` has its own `package.json`, entry, manifest
and tests. `scripts/typings.mjs` reads only the manifest of mission-ui, so nothing is generated into the shell
(measured, R1). `src/index.ts` exports the element, the view types, the event types and `waitingCount`. No other package
depends on it in this feature.

Inside, the parts of the screen are functions that return templates, not elements of their own. All of it is in one
shadow root. This has three effects: no internal events, so the manifest lists only the intents of FR-013; labels and
descriptions can point to each other; and the copy handler sees one tree.

**D2 The behaviour is a pure step function.** `src/logic/session.ts` exports
`step(session, event, view) → { session, intent, focus }`. `intent` is one intent or `null`. The element calls it when
`view` or `status` changes and for each action of the person. It holds the open modal, the state that the person has
seen, what is on its way, drafts and messages ([data-model.md](data-model.md), "Session"). Rules that protect a yes are
in this one place and are tested without a browser: FR-013 to FR-018, FR-020, FR-022, FR-034, FR-037, FR-038, FR-040.

An action takes its facts from `session.shown`, the data of the last render, never from `view`. So a press in the same
moment as a change names what was on the screen. A press marks the item as "on its way" before the event is sent, so
two quick presses send one intent.

**D3 What the host supplies.** `view` holds the lists, the details that were read, the public previews and the newest
result for each item (data-model.md). Results and details carry `order`, a number the host counts up for everything it
supplies. The screen needs it for two questions only: is this result new to me, and was this data read after the loss
(US3-4). Two equal refusals in a row are therefore two results.

**D4 Differences are compared in one function.** `sameItem(a, b)` compares two details with everything in them,
including the preview. It sorts kinds, files and the named hidden fields first and ignores `order` (FR-017). Any other
difference counts, also one the screen does not know. It is used for modals and forms.

**D5 Literal text.** `src/logic/hidden.ts` splits a text into pieces: plain text, hidden character, row of spaces, tabs.
`exactText()` renders each piece as a Lit text binding, which can never become markup, inside
`<span class="exact" dir="auto">` with `unicode-bidi` isolation coming from `dir="auto"`. After a hidden character
follows a mark: an `ocelle-pill-tag` with its name, such as "zero-width space". Marks are ordinary text for a screen
reader. The original character stays in the page before its mark.

- *Copying.* One `copy` listener on the shadow root takes the selected range, removes the marks and puts the rest on the
  clipboard. A probe gave back a text with a zero-width space, two no-break spaces, a lone carriage return, a tab and
  five spaces unchanged (R4). Without the listener, browsers replace no-break spaces and copy the marks.
- *Style.* `.exact` needs `white-space: pre-wrap` and `overflow-wrap: anywhere`. Both are outside the layout list of
  stylelint. A new exception, `E-46`, allows exactly these two with exactly these values in
  `studio-rules-screen/exact-text.ts` and nowhere else. It ends when the library has a literal-text style; the gap is
  recorded (D12).
- *Places without elements.* Accessible names, dialog titles and field labels take plain strings. `plainText()` gives
  the same text with each hidden character replaced by its name in brackets. Rule texts are never used as a label.
- *Tiles* show the text with `exactText()` too. A long text is cut after 280 characters at a piece boundary, with an
  ellipsis and the words "Shortened. Open it to read everything."

**D6 The library elements used.** `ocelle-tabs|tab|tab-panel`, `ocelle-action-row` (`layout="card"`), `ocelle-dialog`,
`ocelle-facts|fact`, `ocelle-notice`, `ocelle-pill-tag`, `ocelle-button`, `ocelle-form-input|select|textarea`,
`ocelle-segmented-choice|segment`, `ocelle-empty-state`, `ocelle-page-header`, `ocelle-progress`. The mosaic is a CSS
grid of one to three columns; a high-priority tile spans two where there are two or more. It uses source order and never
`order` or dense packing, so reading, tab and visual order are the same (FR-003). One `ocelle-dialog` is in the page at a
time: a confirmation and the public-projects question replace the content of the modal, they do not stack.

**D7 One way to show and to test.** Stories are plain CSF modules (`*.stories.ts`) with typed arguments, so the shared
Storybook can take them later. `gallery/` is a small Vite page that lists them and shows one by its address
(`?story=…&theme=…`). Pictures for the operator, the browser tests and a person who wants to look all use this page.

- `test/logic/*.test.mjs` import `.ts` modules directly. Those modules use only syntax that Node can strip; the
  package's `tsconfig.json` enforces it (`erasableSyntaxOnly`) and allows `.ts` in relative imports.
- `test/browser/*.test.mjs` use `test/support/gallery.mjs`: start Vite on a free port of `127.0.0.1`, start Chromium,
  collect page errors, close both. Any page error or console error fails the test.
- The browser is, in this order: the path in `STUDIO_CHROMIUM`; Playwright's own; `chromium` in
  `PLAYWRIGHT_BROWSERS_PATH`. If none starts, the test fails and says why. It never skips. The version that ran is
  printed.
- `test/browser/every-story.test.mjs` opens every story in light and dark, runs axe, and measures at 1280, 900 and 390
  pixels that nothing is wider than the window (FR-028, SC-005, SC-006). It compares the number of stories it visited
  with the number of exported stories, so an empty list fails.

Commands: `pnpm --filter @ocelle/studio-rules check` (types, logic, browser), `… test:logic`, `… test:browser`,
`… gallery`.

**D8 The manifest check knows two packages.** `scripts/check-manifest.mjs` takes its packages from a table: directory,
package name and prefix (`packages/mission-ui` → `sk-`, `packages/studio-rules` → `studio-`). Each package's manifest is
made again and compared on its own. An event name must start with its package's prefix. A dispatch in a listed package
must be declared in that package's own manifest; in any other package it must be declared in mission-ui's, as today. The
rules that need no TypeScript are moved to `scripts/manifest-rules.mjs`, so they have fast tests that the hygiene gate
runs. See [contracts/manifest-check.md](contracts/manifest-check.md).

**D9 axe-core.** The accessibility check needs it, and it is not in the lockfile. Version 4.14.1 is 44 days old (the
minimum is 14), has no dependencies and no install script, and its licence is MPL-2.0. It is used only in tests and not
shipped, and it is not changed. The alternative, writing accessibility checks by hand, would test less.

**D10 One new CI gate, `studio-rules`.** Its command is `pnpm --filter @ocelle/studio-rules check`. It follows the
rules of `docs/ci.md`: a job with that id, a plant directory, an entry in the proof matrix, `all.needs` and the
proof-record schema. Its three plants are a type error, a yes that ignores a changed state (logic) and a story that is
wider than the window (browser). The browser is installed by a separate step before the gate step,
`pnpm exec playwright install --only-shell chromium`: the revision is fixed by the pinned Playwright version. The proof
leg gets the same step, only for this gate. See [contracts/ci-gate.md](contracts/ci-gate.md) and R5 for the other ways.

**D11 The look.** No pixel baseline is made: baselines must come from the pinned image (`scripts/visual.sh`), which
cannot run in this environment, and the `visual` gate is dormant (#69). Instead, the browser tests measure what can break
(columns, spans, order, overflow, overlap at 200 % text), and the operator sees pictures in light, dark and at 390
pixels next to the mockups (SC-008). The report says "pixel comparison: not run". When `visual` returns, the stories are
ready for it.

**D12 Component gaps.** `docs/design/rules/component-gaps.md` lists each gap of the spec, plus the literal-text style of
D5: what is missing, what is used instead, which screen shows it. It is handed to the design library by the operator.
No issue is opened from here.

**D13 Words.** All interface sentences are in `src/defaults/words.ts`. `defaults/` is the place that the data-driven gate
already sets aside for vocabulary; a test reads this file and refuses the words that FR-026 excludes. State names in the
code avoid the words that this gate reserves for missions (`approved`, `done`, `failed`, `unknown`, …): items are
`proposal`, `rule` and `question`; an answer is `stored`, not "done".

**D14 Notes of the last spec check.** SPEC-3-01: FR-040 is tested with a version for a public project, and with one for
all projects that is changed to one private project, where no later question follows. SPEC-3-02: an answer that is on its
way keeps its message when the sign-in ends for another reason, as US7-4 says for "offline"; no answer is offered in
either case.

## Phases

Each phase is one red commit (tests), then green, then an independent review.

| Phase | Content | Requirements |
|---|---|---|
| 1 Foundation | Package, types, gallery, test support; manifest check with plants; hidden characters, literal text, copying; dates; words | FR-007 to FR-012, FR-024, FR-027, FR-030 to FR-033; US8 |
| 2 Read and answer | Mosaic with three tabs; modal of a waiting rule with everything a yes covers; approve, reject; differences; on its way, stored; loading, offline, sign-in ended | FR-001 to FR-006, FR-013 to FR-017, FR-034, FR-039, FR-040; US1, US2, US7 |
| 3 When it does not go as planned, approved rules | All answer states, refusals, results after closing; approved rules, stop, public projects | FR-015, FR-018 to FR-020, FR-035 to FR-037; US3, US4 |
| 4 Forms and questions | Add and change, save states, drafts, field problems; questions | FR-021 to FR-023, FR-036, FR-038; US5, US6 |
| 5 Proof | CI gate with plants; every fixture and state as a story; keyboard-only path; text zoom, forced colours, reduced motion; gap record; docs | FR-025, FR-026, FR-028, FR-029, FR-031; SC-001 to SC-009 |

The operator gets pictures at the end of phases 2, 3 and 4, so corrections come before phase 5 (SC-008).

## Project Structure

### Documentation (this feature)

```text
specs/030-kiblet-rules-screens/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── contracts/intents.md          # the events and their exact content
├── contracts/manifest-check.md   # what the manifest check accepts and refuses
├── contracts/ci-gate.md          # the new gate, its plants and its proof entry
├── approvals.md, checklists/, reviews/, triage.ref
└── tasks.md                      # made after the plan gate
```

### Source Code (repository root)

```text
packages/studio-rules/
├── package.json, tsconfig.json, README.md
├── custom-elements-manifest.config.mjs, custom-elements.json
├── gallery/                      # index.html, main.ts, vite.config.ts
├── src/
│   ├── index.ts
│   ├── types.ts                  # view types and intents
│   ├── defaults/words.ts
│   ├── logic/                    # hidden, dates, differences, publicreach, session, form, count
│   └── elements/studio-rules-screen/
│       ├── studio-rules-screen.ts    # the element (@screen), the only place that sends events
│       ├── exact-text.ts             # literal text, marks, copying; the one style exception
│       ├── mosaic-parts.ts, proposal-parts.ts, rule-parts.ts, public-parts.ts,
│       │   question-parts.ts, form-parts.ts, state-parts.ts
│       ├── fixtures.ts
│       └── *.stories.ts
└── test/
    ├── logic/*.test.mjs
    ├── browser/*.test.mjs
    └── support/gallery.mjs

scripts/check-manifest.mjs, scripts/manifest-rules.mjs, scripts/manifest-rules.test.mjs
gates/plants/manifest/, gates/plants/studio-rules/
.github/workflows/ci.yml                                  # one job, one matrix entry, all.needs
kitty-specs/…/gate-proof-record.schema.json               # the gate's name in the enum, as for earlier gates
stylelint.config.mjs                                      # exception E-46
package.json, pnpm-lock.yaml                              # axe-core, script names, test list
docs/ci.md, docs/design/rules/component-gaps.md
```

**Structure Decision**: a new package under `packages/`. It is a package-structure decision and not an architectural
change in the sense of principle II: no responsibility moves between screen, shell, host and core. Nothing under
`crates/`, `apps/desktop`, `apps/dashboard`, `packages/mission-shell`, `packages/mission-ui` or a Cargo file changes. A
test in phase 5 and `quickstart.md` check the list of changed files (SC-009).

## Risks

| Risk | Answer |
|---|---|
| The manifest check gets weaker | Five plants, one for each wrong example of US8-2; the old plants stay |
| The session logic grows hard to follow | It is one pure function with a table of states in data-model.md; each row has a test |
| Browser tests are unstable | No fixed waits; one browser per file; animations off through reduced motion except where it is tested |
| CI cannot fetch the browser | The job fails and says so; it is not skipped. One new outside host for CI: Playwright's download host |
| Chromium passes and the desktop's webview differs | Named as a limit (R7); #191 tests in the real host |

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Style exception E-46 (V) | Spaces, line breaks and long words of a rule must be visible (FR-007, FR-011) | Library styles either lose spaces or add a filled box; replacing spaces by other characters changes the text |
| No pixel baselines (IV) | They cannot be made here in the pinned image | Baselines from another browser would fail or mean nothing in CI |
