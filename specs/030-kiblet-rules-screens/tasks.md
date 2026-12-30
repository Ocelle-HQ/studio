---
description: "Tasks for the Rules screens, a mosaic with one modal per rule"
---

# Tasks: The Rules screens, a mosaic with one modal per rule

**Input**: `specs/030-kiblet-rules-screens/`: spec.md (US1 to US8, FR-001 to FR-040, SC-001 to SC-009), plan.md (D1 to
D18, Phases), research.md, data-model.md, contracts/ (intents, manifest-check, ci-gate, story-suite, story-catalogue),
quickstart.md

**Tests**: required (constitution VIII). Each phase starts with one red commit that holds tests only and is recorded with
`red.sh N phase`. Every behaviour of a green task has a red test in the same phase. What a test needs to load but what
is no test file for the flow goes into the scaffold commit before it (plan, Phases). No phase is exempt.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: other files than the open tasks beside it, so it can be done in any order with them.
- **[Story]**: US1 to US8 of spec.md; none for work that serves all.
- **Needs**: tasks that come first. **Paths**: what the task adds (A) or modifies (M).

In every task: hidden characters are written as escapes, example data is made up, nothing of FR-032 changes, and no
check that did not run is reported as passed.

---

## Phase 1: Flow — a suite of its own for this package (US8)

**Goal**: a failing browser test of the later phases is usable red, and nothing changes for any other suite (plan D17,
D18, contracts/story-suite.md). No package exists yet.

**Independent test**: the cases of the table "Tests" in contracts/story-suite.md pass in the `node` suite with made-up
packages and no browser; `sync-check.mjs` finds the installed copies equal.

### Red

- [ ] T001 [P] [US8] Selection tests: what selects `studio-rules` and what does not, the `node` suite leaves its files out, the missing-module rule is the one of `node`, a changed test of the package is not "uncovered". Needs: none. Paths: M `tooling/speckit/test/story-suites.test.mjs`.
- [ ] T002 [P] [US8] Exit tests: each row of the table "Tests" of contracts/story-suite.md, with both importers, other importers, another package, the `node` suite, a variable set by the caller; a hand run without the package names the suite as left out; the suite with the package but no test file gives 2. Needs: none. Paths: M `tooling/speckit/test/story-test-exit.test.mjs`.
- [ ] T003 [P] [US8] The first row with the real Vite, for `test:story-flow`. Needs: none. Paths: M `tooling/speckit/test/story-test-fixtures.test.mjs`.
- [ ] T004 [P] [US8] A phase that changes only `packages/studio-rules` gets the `lit` lens and not `frontend`; the lenses for mission-ui, mission-shell and another package stay as they are. Needs: none. Paths: M `tooling/speckit/test/review-plan-phase.test.mjs`.

### Green

- [ ] T005 [US8] The suite in the selection. Needs: T001. Paths: M `tooling/speckit/bin/story-suites.mjs`.
- [ ] T006 [US8] The suite in the runner, and the exception in the hook: only for this suite, only `bufferutil` and `fsevents`, only from the two bundles by real path. Needs: T002, T003, T005. Paths: M `tooling/speckit/bin/story-test.sh`, M `tooling/speckit/bin/story-missing-hook.mjs`.
- [ ] T007 [US8] The `lit` lens covers the package, `frontend` leaves it out; the texts that name the packages. Needs: T004. Paths: M `tooling/speckit/governance/classes.json`, M `tooling/speckit/architecture-review.md`, M `tooling/speckit/extensions/squad/commands/speckit.squad.lens.md`, M `.claude/agents/triage-tara.md`, M `.claude/skills/ocelle-land/SKILL.md`.
- [ ] T008 [US8] The comments of the story extension, then the installed copies with `install.sh`; `sync-check.mjs` and the hygiene gate pass. Needs: T005 to T007. Paths: M `tooling/speckit/extensions/story/story-config.yml`, M `tooling/speckit/extensions/story/scripts/tdd-check.sh`, M `.specify/extensions/story/story-config.yml`, M `.specify/extensions/story/scripts/tdd-check.sh`, M `.specify/extensions/squad/commands/speckit.squad.lens.md`, M `.specify/extensions/squad/.specify-dev/agent-commands/claude/speckit-squad-lens/SKILL.md`.
- [ ] T009 [US8] The workflow document: five suites, what selects the new one, its need for a Chromium, the exception, the lenses and units. Needs: T005 to T007. Paths: M `docs/development-workflow.md`.

---

## Phase 2: Foundation — package, literal text, manifest check (US8, base of US2)

**Goal**: the package can be shown and tested by itself; any text is shown literally with marks and copied unchanged; the
manifest check accepts `studio-` for this package only.

**Independent test**: `pnpm --filter @ocelle/studio-rules check` and `pnpm manifest:check` pass; each wrong example of
contracts/manifest-check.md fails.

### Scaffold (one commit, no test file, no behaviour)

- [ ] T010 The package with its scripts, settings, an element that renders nothing, the view and intent types of data-model.md and contracts/intents.md, stubs of the modules that the tests of this phase load, `axe-core` 4.14.1 and the lockfile. The package script refuses an empty list of test files. Needs: phase 1. Paths: A `packages/studio-rules/package.json`, A `packages/studio-rules/tsconfig.json`, A `packages/studio-rules/custom-elements-manifest.config.mjs`, A `packages/studio-rules/custom-elements.json`, A `packages/studio-rules/src/index.ts`, A `packages/studio-rules/src/types.ts`, A `packages/studio-rules/src/defaults/words.ts`, A `packages/studio-rules/src/logic/hidden.ts`, A `packages/studio-rules/src/logic/dates.ts`, A `packages/studio-rules/src/elements/studio-rules-screen/studio-rules-screen.ts`, A `packages/studio-rules/src/elements/studio-rules-screen/exact-text.ts`, A `scripts/manifest-rules.mjs`, M `package.json`, M `pnpm-lock.yaml`.
- [ ] T011 The gallery with its steps (`press`, `fill`, `supply`; `ready` or `failed`), the self-test pages (a target that is too small, a too-wide row in an open dialog, a step that matches nothing, a sample page for literal text) and the test support: Vite on a free port, Chromium by the order of plan D7, page errors, axe with `target-size`, the measuring of every element that can scroll sideways. Needs: T010. Paths: A `packages/studio-rules/gallery/index.html`, A `packages/studio-rules/gallery/main.ts`, A `packages/studio-rules/gallery/steps.ts`, A `packages/studio-rules/gallery/vite.config.ts`, A `packages/studio-rules/gallery/self-tests/index.ts`, A `packages/studio-rules/test/support/gallery.mjs`.

### Red

- [ ] T012 [P] [US2] Hidden characters: each row of the table of pieces; every code point of the properties is marked or is one of the named exceptions; emoji, tag flags, Persian joiners, carriage returns; joining the pieces gives the text (property test); `plainText()`; the names of marks; shortening at 280 units with the three cases of plan D5. Needs: T010. Paths: A `packages/studio-rules/test/logic/hidden.test.mjs`.
- [ ] T013 [P] Dates from the host's time and zone ("Today, 09:12", "28 December, 15:20", the year if it is another one, midnight in another zone), and the words that FR-026 excludes. Needs: T010. Paths: A `packages/studio-rules/test/logic/dates.test.mjs`, A `packages/studio-rules/test/logic/words.test.mjs`.
- [ ] T014 [P] [US2] Literal text in the browser: markup adds no element or link; the place of each character and mark for U+202E, U+2066 and a stray U+2069 with a neighbour; a right-to-left text that begins with a hidden character; marks in the accessibility tree; copying from a text, a text area and an input. Needs: T011. Paths: A `packages/studio-rules/test/browser/exact-text.test.mjs`.
- [ ] T015 [P] [US8] The support itself: the self-test pages are reported (too small target, too wide row, failed step), a page error fails, no browser fails with a reason and does not skip. Needs: T011. Paths: A `packages/studio-rules/test/browser/support.test.mjs`.
- [ ] T016 [P] [US8] Every story against the catalogue, in both directions and with the expected number (1), in light and dark: `ready`, the visible words, axe, 1280, 900 and 390 pixels. Needs: T011. Paths: A `packages/studio-rules/test/browser/every-story.test.mjs`.
- [ ] T017 [P] [US8] The rules of the manifest check that need no install, and its five plants; the two old plants stay. The test is in `test:scripts` (the list is changed in T020). Needs: T010. Paths: A `scripts/manifest-rules.test.mjs`, M `gates/plants/manifest/plant.json`, A `gates/plants/manifest/plant-studio-events.ts.plant`.
- [ ] T018 [P] [US2] The two stylelint plants of plan D5: the exception in another file, another value in the same file. Needs: T010. Paths: M `gates/plants/stylelint/plant.json`, A `gates/plants/stylelint/plant-exact-elsewhere.ts.plant`.

### Green

- [ ] T019 [US2] `pieces`, `plainText`, shortening, dates and words. Needs: T012, T013. Paths: M `packages/studio-rules/src/logic/hidden.ts`, M `packages/studio-rules/src/logic/dates.ts`, M `packages/studio-rules/src/defaults/words.ts`.
- [ ] T020 [US8] The manifest check with its table of packages; `manifest:generate` makes both manifests; the new test in `test:scripts`. The results for mission-ui stay the same. Needs: T017. Paths: M `scripts/check-manifest.mjs`, M `scripts/manifest-rules.mjs`, M `package.json`.
- [ ] T021 [US2] `exactText()`, marks, direction boxes and the copy listener; stylelint exception E-47. Needs: T014, T018, T019. Paths: M `packages/studio-rules/src/elements/studio-rules-screen/exact-text.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/studio-rules-screen.ts`, M `stylelint.config.mjs`.
- [ ] T022 [US7] The state "the rules are being read" with its story and fixture (catalogue, phase 2). Needs: T015, T016. Paths: A `packages/studio-rules/src/elements/studio-rules-screen/state-parts.ts`, A `packages/studio-rules/src/elements/studio-rules-screen/fixtures.ts`, A `packages/studio-rules/src/elements/studio-rules-screen/screen.stories.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/studio-rules-screen.ts`.
- [ ] T023 [US8] The package's README, and the repository's: prefix and manifest of each package, "Add an element". The rule for the lit pins names the package. eslint, stylelint, no-I/O, data-driven, manifest and hygiene pass; the legs `manifest` and `stylelint` of the gate proof pass locally. Needs: T019 to T022. Paths: A `packages/studio-rules/README.md`, M `README.md`, M `docs/ci.md`.

---

## Phase 3: Read a waiting rule and answer it (US1, US2, US7)

**Goal**: the mosaic with three tabs, the modal of a waiting rule with everything a yes covers, approve and reject, and
the states of the whole screen.

**Independent test**: with the keyboard alone, open a waiting rule, read it, approve it; the two events have the exact
content and the focus is where FR-034 says.

**Rule for the later results**: `step` treats every result that this phase does not present yet (proof, no proof,
refused, lost) so that no yes is offered; phase 4 adds their sentences and actions.

### Scaffold

- [ ] T024 Stubs of the modules that the tests of this phase load. Needs: phase 2. Paths: A `packages/studio-rules/src/logic/session.ts`, A `packages/studio-rules/src/logic/differences.ts`, A `packages/studio-rules/src/logic/publicreach.ts`, A `packages/studio-rules/src/logic/count.ts`.

### Red

- [ ] T025 [P] [US1] The step function for P: opening, approve and reject with exact content and `shown`; the confirmation; two quick presses; a press in the moment of a change; closing sends nothing; `stored` in an open and a closed modal; each action of FR-013 that stays in the screen gives no intent; rows 1, 2, 3, 8 to 15 of the answer table for P; ending of `signed-out`, also with `offline` between. Needs: T024. Paths: A `packages/studio-rules/test/logic/session-proposal.test.mjs`.
- [ ] T026 [P] [US2] Differences and snapshots: another order of kinds or files is none; a change of any other part is one, also only the preview; a preview without content; what `agreed` takes over; a change while closed. One assertion prints `plant check: an answer was offered for a changed state` when it fails (contracts/ci-gate.md). Needs: T024. Paths: A `packages/studio-rules/test/logic/differences.test.mjs`.
- [ ] T027 [P] [US2] The public statement and what public projects lose, with both cases of SPEC-3-01; the count of waiting items with "not known". Needs: T024. Paths: A `packages/studio-rules/test/logic/publicreach.test.mjs`, A `packages/studio-rules/test/logic/count.test.mjs`.
- [ ] T028 [P] [US1] The mosaic: three, two and one columns, the span of a high-priority tile, the order on the page, of reading and of Tab. The message of a wrong number of columns is `plant check: wrong number of columns`. Needs: T024. Paths: A `packages/studio-rules/test/browser/layout.test.mjs`.
- [ ] T029 [P] [US1] The waiting rule in the browser: the keyboard path of SC-001; the exact events, bubbling and composed; every field of FR-006; the accessible name of a tile; a click outside; the content of each case of US2. Needs: T024. Paths: A `packages/studio-rules/test/browser/proposal.test.mjs`.
- [ ] T030 [P] [US7] Focus and announcements for what this phase shows: each row of the two focus tables that applies, with and without reduced motion, never on `body`; each announced state of plan D15 that applies. Needs: T024. Paths: A `packages/studio-rules/test/browser/focus.test.mjs`, A `packages/studio-rules/test/browser/announce.test.mjs`.
- [ ] T031 [P] The 41 rows of phase 3 of the catalogue; expected number 42. Needs: T024. Paths: M `packages/studio-rules/test/browser/every-story.test.mjs`.

### Green

- [ ] T032 [US2] Differences, public reach and the count. Needs: T026, T027. Paths: M `packages/studio-rules/src/logic/differences.ts`, M `packages/studio-rules/src/logic/publicreach.ts`, M `packages/studio-rules/src/logic/count.ts`, M `packages/studio-rules/src/index.ts`.
- [ ] T033 [US1] The step function for P and for the whole screen. Needs: T025, T032. Paths: M `packages/studio-rules/src/logic/session.ts`.
- [ ] T034 [US1] The mosaic with tabs, tiles, messages above the tabs, and the states of US7. Needs: T028, T033. Paths: A `packages/studio-rules/src/elements/studio-rules-screen/mosaic-layout.ts`, A `packages/studio-rules/src/elements/studio-rules-screen/mosaic-parts.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/state-parts.ts`, M `packages/studio-rules/src/defaults/words.ts`.
- [ ] T035 [US2] The modal of a waiting rule: facts, warnings, differences, clashes, endings, replaced parts, public reach, what is lost, the confirmation, and what each row offers. Needs: T029, T033. Paths: A `packages/studio-rules/src/elements/studio-rules-screen/proposal-parts.ts`.
- [ ] T036 [US1] The element: properties, rendering, the intents with literal names, focus, announcements; the manifest. Needs: T030, T034, T035. Paths: M `packages/studio-rules/src/elements/studio-rules-screen/studio-rules-screen.ts`, M `packages/studio-rules/custom-elements.json`.
- [ ] T037 The stories and fixtures of phase 3. Needs: T031, T036. Paths: M `packages/studio-rules/src/elements/studio-rules-screen/fixtures.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/screen.stories.ts`, A `packages/studio-rules/src/elements/studio-rules-screen/mosaic.stories.ts`, A `packages/studio-rules/src/elements/studio-rules-screen/proposal.stories.ts`, A `packages/studio-rules/src/elements/studio-rules-screen/characters.stories.ts`.
- [ ] T038 `check` is timed and the time is reported with the machine; all lint gates, manifest and hygiene pass. Needs: T032 to T037. Paths: none.

**After the review (orchestrator)**: pictures of RUL-02, RUL-03, RUL-04, RUL-11 and RUL-12 in light, dark and at 390
pixels next to the mockups go to the operator (SC-008).

---

## Phase 4: When it does not go as planned, and approved rules (US3, US4)

**Goal**: every answer state is shown truthfully and never leads to a second or a wrong yes; approved rules can be read,
stopped and given to public projects.

**Independent test**: drive one modal through each answer state and count the events; use each action of an approved rule.

### Red

- [ ] T039 [P] [US3] The answer states: rows 1 to 8 and each result of "What a refusal adds" with rows 11 to 15; when each result stops deciding; `order`, with a late detail from before a loss; a newer version, open and closed, with the cases named in data-model.md; an unknown `is` or `why`; results at the first appearance. Needs: phase 3. Paths: A `packages/studio-rules/test/logic/session-answers.test.mjs`.
- [ ] T040 [P] [US3] Results after closing: message, tag, opening from the message, more than one message, another modal open, no tabs shown, the focus only when its tile is gone. Needs: phase 3. Paths: A `packages/studio-rules/test/logic/session-messages.test.mjs`.
- [ ] T041 [P] [US4] The step function for R and U: stop with its confirmation; the public question after an approval and from an approved rule; exact content and `shown`; "Private projects only" and "Not now" send nothing; a changed, missing or unread preview; a loss in U; an approved rule reaches row 15. Needs: phase 3. Paths: A `packages/studio-rules/test/logic/session-rule.test.mjs`.
- [ ] T042 [P] [US3] In the browser: no password field in any state; the sentence and actions of each refusal; two equal refusals are both announced; a message waits for the open modal; the focus rows that this phase adds. Needs: phase 3. Paths: A `packages/studio-rules/test/browser/answers.test.mjs`, M `packages/studio-rules/test/browser/focus.test.mjs`, M `packages/studio-rules/test/browser/announce.test.mjs`.
- [ ] T043 [P] [US4] In the browser: tiles and modal of approved rules, the stop confirmation, the public-projects modal with variants and a private project apart. Needs: phase 3. Paths: A `packages/studio-rules/test/browser/rule.test.mjs`.
- [ ] T044 [P] The 33 rows of phase 4 of the catalogue; expected number 75. Needs: phase 3. Paths: M `packages/studio-rules/test/browser/every-story.test.mjs`.

### Green

- [ ] T045 [US3] All answer states, their ends, newer versions and messages in the step function. Needs: T039, T040. Paths: M `packages/studio-rules/src/logic/session.ts`.
- [ ] T046 [US4] R and U in the step function. Needs: T041, T045. Paths: M `packages/studio-rules/src/logic/session.ts`.
- [ ] T047 [US3] The sentences and actions of each state in the modal and above the tabs. Needs: T042, T045. Paths: M `packages/studio-rules/src/elements/studio-rules-screen/state-parts.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/proposal-parts.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/mosaic-parts.ts`, M `packages/studio-rules/src/defaults/words.ts`.
- [ ] T048 [US4] Approved rules and the public-projects modal; their intents and the manifest. Needs: T043, T046. Paths: A `packages/studio-rules/src/elements/studio-rules-screen/rule-parts.ts`, A `packages/studio-rules/src/elements/studio-rules-screen/public-parts.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/studio-rules-screen.ts`, M `packages/studio-rules/custom-elements.json`.
- [ ] T049 The stories and fixtures of phase 4. Needs: T044, T047, T048. Paths: M `packages/studio-rules/src/elements/studio-rules-screen/fixtures.ts`, A `packages/studio-rules/src/elements/studio-rules-screen/answers.stories.ts`, A `packages/studio-rules/src/elements/studio-rules-screen/rule.stories.ts`, A `packages/studio-rules/src/elements/studio-rules-screen/public.stories.ts`.

**After the review (orchestrator)**: pictures of RUL-06, RUL-07 and RUL-08 and of the answer states go to the operator.

---

## Phase 5: Forms and questions (US5, US6)

**Goal**: a rule can be written or changed without losing what was written and without a second save; questions can be
answered.

**Independent test**: fill in the form for a new, a waiting and an approved rule and check each event; use both answers of
a question.

### Scaffold

- [ ] T050 The stub of the form module. Needs: phase 4. Paths: A `packages/studio-rules/src/logic/form.ts`.

### Red

- [ ] T051 [P] [US5] Drafts and content: the complete rule in the intent; empty fields; source and links unchanged; carriage returns; kinds that do not fit; free kinds and files one per line; the public statement and what is lost; the check for hidden characters and an edit after it. Needs: T050. Paths: A `packages/studio-rules/test/logic/form.test.mjs`.
- [ ] T052 [P] [US5] The step function for F: rows 1 to 6, 9 to 11, 13 and 15; changed data and a project that became public; a save on its way, refused, lost, not stored, not checked; field problems; "separate yes"; a newer version keeps the draft; a form opened again from the message; no second save; "Write it as a new rule". Needs: T050. Paths: A `packages/studio-rules/test/logic/session-form.test.mjs`.
- [ ] T053 [P] [US6] The step function for Q: both answers with `seen`; a changed record; answered elsewhere; lost and gone. Needs: T050. Paths: A `packages/studio-rules/test/logic/session-question.test.mjs`.
- [ ] T054 [P] [US5] The form in the browser: labels, errors at their field, the group of kinds with its name, error and focus, fields locked while a save is on its way, closing with written text; the focus and announcement rows that this phase adds. Needs: T050. Paths: A `packages/studio-rules/test/browser/form.test.mjs`, M `packages/studio-rules/test/browser/focus.test.mjs`, M `packages/studio-rules/test/browser/announce.test.mjs`.
- [ ] T055 [P] [US6] Questions in the browser: tiles, modal, the earlier text, the exact events. Needs: T050. Paths: A `packages/studio-rules/test/browser/question.test.mjs`.
- [ ] T056 [P] The 33 rows of phase 5 of the catalogue; expected number 108. Needs: T050. Paths: M `packages/studio-rules/test/browser/every-story.test.mjs`.

### Green

- [ ] T057 [US5] The form module, and F in the step function. Needs: T051, T052. Paths: M `packages/studio-rules/src/logic/form.ts`, M `packages/studio-rules/src/logic/session.ts`.
- [ ] T058 [US6] Q in the step function. Needs: T053, T057. Paths: M `packages/studio-rules/src/logic/session.ts`.
- [ ] T059 [US5] The form with its fields, toggles, check, states and intents. Needs: T054, T057. Paths: A `packages/studio-rules/src/elements/studio-rules-screen/form-parts.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/studio-rules-screen.ts`, M `packages/studio-rules/src/defaults/words.ts`, M `packages/studio-rules/custom-elements.json`.
- [ ] T060 [US6] Questions: tiles, modal, intent. Needs: T055, T058. Paths: A `packages/studio-rules/src/elements/studio-rules-screen/question-parts.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/mosaic-parts.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/studio-rules-screen.ts`, M `packages/studio-rules/src/defaults/words.ts`, M `packages/studio-rules/custom-elements.json`.
- [ ] T061 The stories and fixtures of phase 5; `check` is timed and reported with the machine. Needs: T056, T059, T060. Paths: M `packages/studio-rules/src/elements/studio-rules-screen/fixtures.ts`, A `packages/studio-rules/src/elements/studio-rules-screen/form.stories.ts`, A `packages/studio-rules/src/elements/studio-rules-screen/question.stories.ts`.

**After the review (orchestrator)**: pictures of RUL-09 and RUL-10 go to the operator. Phase 6 starts only after the
operator has seen the pictures of phases 3 to 5 (SC-008).

---

## Phase 6: Proof — the CI gate, hard conditions, records (US8, all)

**Goal**: CI protects the screens with a gate that is proven to fail; the conditions that are easy to forget are tested;
gaps and limits are written down.

**Independent test**: `node scripts/gate-proof.mjs leg --gate studio-rules` and `… coverage` pass; the hygiene gate passes.

### Red

- [ ] T062 [P] [US8] The exact list of active gates holds `studio-rules`; the browser step of the shared proof job runs only for it. The gate's three plants. Needs: phase 5. Paths: M `scripts/gate-proof/gate-proof.test.mjs`, A `gates/plants/studio-rules/plant.json`, A `gates/plants/studio-rules/plant-type.stories.ts.plant`.
- [ ] T063 [P] 320 × 256 pixels for the mosaic, the longest modal and the form: nothing scrolls sideways, Tab reaches every action, whose whole box is in view. Needs: phase 5. Paths: A `packages/studio-rules/test/browser/reflow.test.mjs`.
- [ ] T064 [P] 200 % text: nothing overlaps or is cut off. Forced colours: focus, selected tab, warnings and marks can be told apart. Reduced motion: nothing moves. 10,000 characters in a text, a word and a project name; 50 kinds, paths and links. Needs: phase 5. Paths: A `packages/studio-rules/test/browser/conditions.test.mjs`.
- [ ] T065 [P] All intents together: each row of contracts/intents.md exactly once with exact content; every action that stays in the screen gives zero `studio-` events; every state of the spec has a row in the catalogue. Needs: phase 5. Paths: A `packages/studio-rules/test/browser/intents.test.mjs`.

T063 to T065 may pass at once where earlier phases already meet them. Such a test is a guard: the red commit says so, and
at least T062 fails.

### Green

- [ ] T066 [US8] The gate: job, matrix entry, browser step, `all.needs`, the schema's list. The local proof leg passes; the timeouts are about twice the measured times; if a goal of contracts/ci-gate.md is missed, the cuts of plan D10 are made in their order. Needs: T062. Paths: M `.github/workflows/ci.yml`, M `kitty-specs/storybook-scaffold-01M3SYDA/contracts/gate-proof-record.schema.json`.
- [ ] T067 What T063 to T065 find. Needs: T063 to T065. Paths: M `packages/studio-rules/src/elements/studio-rules-screen/studio-rules-screen.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/form-parts.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/mosaic-layout.ts`.
- [ ] T068 [P] The record of component gaps, linked from the design README, which also states that the password is typed in the desktop host's window. Needs: phase 5. Paths: A `docs/design/rules/component-gaps.md`, M `docs/design/rules/README.md`.
- [ ] T069 [P] [US8] The gate in the documents: what it checks, its time, the browser whose bytes are not checked, the condition for the return of `visual`, what is not checked. Needs: T066. Paths: M `docs/ci.md`, M `README.md`.
- [ ] T070 The final checks at the last commit, each named as passed, failed or not run: `check`, all active gates that can run locally, the proof legs that changed, hygiene, and the command of quickstart.md "What must not have changed", whose output and commit are in the report of the phase (SC-009). Needs: T066 to T069. Paths: none.

---

## Dependencies

Phase 1 → 2 → 3 → 4 → 5 → 6. Phases 3 to 5 share `session.ts` and the element, so they do not run beside each other.
Within a phase: scaffold, red, green. The first useful result for the operator is phase 3.

## Coverage

| Requirements | Tasks |
|---|---|
| FR-001 to FR-006, FR-034, FR-035 | T025, T028 to T030, T033 to T036, T043, T048, T055, T060 |
| FR-007 to FR-012 | T012, T014, T019, T021 |
| FR-013, FR-014, FR-016, FR-017 | T025, T026, T032, T033, T041, T046, T065 |
| FR-015, FR-018 to FR-020, FR-037 | T039 to T042, T045 to T048 |
| FR-021 to FR-023, FR-036, FR-038 | T041, T051, T052, T054, T057, T059 |
| FR-024 to FR-027 | T010, T013, T023, T068 |
| FR-028, FR-029 | T016, T030, T031, T044, T056, T063, T064 |
| FR-030 to FR-033 | T001 to T009, T015, T017, T020, T062, T066, T070 |
| FR-039, FR-040 | T022, T025, T027, T032, T034, T051 |
| SC-001 to SC-009 | T029, T065, T014, T039, T016, T063, T017, pictures after phases 3 to 5, T070 |
