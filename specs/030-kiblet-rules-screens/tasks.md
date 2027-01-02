---
description: "Tasks for the Rules screens, a mosaic with one modal per rule"
---

# Tasks: The Rules screens, a mosaic with one modal per rule

**Input**: `specs/030-kiblet-rules-screens/`: spec.md (US1 to US8, FR-001 to FR-040, SC-001 to SC-009), plan.md (D1 to
D18, Phases), research.md, data-model.md, contracts/ (intents, manifest-check, ci-gate, story-suite, story-catalogue),
quickstart.md

**Tests**: required (constitution VIII). Each phase starts with one red commit that holds tests only and is recorded
with `red.sh N phase`. Every behaviour of a green task has a red test in the same phase. What a test needs to load but
what is no test file for the flow goes into the scaffold commit before it (plan, Phases). No phase is exempt.

**Red on the scaffold**: in every phase, each new test file that imports or loads something from the scaffold has at
least one failing assertion on the scaffold. One such file that passes there makes the red run on base unusable
(`moduleRed` in `tooling/speckit/bin/story-suites.mjs`). A failing file whose output has a syntax or module error is
no evidence either. So:

- A stub exports every name that the tests of its phase use, and has no behaviour.
- A test takes a name that is new in a module from an earlier phase with `import * as`; a missing named import is a
  syntax error. It imports no module that neither the scaffold nor an earlier phase has.
- A browser test imports only the test support in Node; stories, fixtures and elements are loaded by the page.
- Phases 1, 4 and 6 have no scaffold. Their tests import only modules that exist when the phase starts, and the red
  commit fails by assertions.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: other files than the open tasks beside it, so it can be done in any order with them.
- **[Story]**: US1 to US8 of spec.md; none for work that serves all.
- **Needs**: tasks that come first. **Paths**: what the task adds (A) or modifies (M).
- **Fields**: the constrained fields of data-model.md that the task defines or whose behaviour it implements.

In every task: hidden characters are written as escapes, example data is made up, nothing of FR-032 changes, and no
check that did not run is reported as passed.

---

## Phase 1: Flow — a suite of its own for this package (US8)

**Goal**: a failing browser test of the later phases is usable red, and nothing changes for any other suite (plan D17,
D18, contracts/story-suite.md). No package exists yet.

**Independent test**: the cases of the table "Tests" in contracts/story-suite.md pass in the `node` suite with made-up
packages and no browser; `sync-check.mjs` finds the installed copies equal.

### Red

- [X] T001 [P] [US8] Selection tests: what selects `studio-rules` and what does not, the `node` suite leaves its files out, the missing-module rule is the one of `node`, a changed test of the package is not "uncovered". Needs: none. Paths: M `tooling/speckit/test/story-suites.test.mjs`.
- [X] T002 [P] [US8] Exit tests: each row of the table "Tests" of contracts/story-suite.md, with both importers, other importers, another package, the `node` suite, a variable set by the caller; a hand run without the package names the suite as left out; the suite with the package but no test file gives 2. Needs: none. Paths: M `tooling/speckit/test/story-test-exit.test.mjs`.
- [X] T003 [P] [US8] The first row with the real Vite, for `test:story-flow`. Needs: none. Paths: M `tooling/speckit/test/story-test-fixtures.test.mjs`.
- [X] T004 [P] [US8] A phase that changes only `packages/studio-rules` gets the `lit` lens and not `frontend`; the lenses for mission-ui, mission-shell and another package stay as they are. Needs: none. Paths: M `tooling/speckit/test/review-plan-phase.test.mjs`.

### Green

- [X] T005 [US8] The suite in the selection. Needs: T001. Paths: M `tooling/speckit/bin/story-suites.mjs`.
- [X] T006 [US8] The suite in the runner, and the exception in the hook: only for this suite, only `bufferutil` and `fsevents`, only from the two bundles by real path. Needs: T002, T003, T005. Paths: M `tooling/speckit/bin/story-test.sh`, M `tooling/speckit/bin/story-missing-hook.mjs`.
- [X] T007 [US8] The `lit` lens covers the package, `frontend` leaves it out; the texts that name the packages. Needs: T004. Paths: M `tooling/speckit/governance/classes.json`, M `tooling/speckit/architecture-review.md`, M `tooling/speckit/extensions/squad/commands/speckit.squad.lens.md`, M `.claude/agents/triage-tara.md`, M `.claude/skills/ocelle-land/SKILL.md`.
- [X] T008 [US8] The comments of the story extension, then the installed copies with `install.sh`; `sync-check.mjs` and the hygiene gate pass. Needs: T005 to T007. Paths: M `tooling/speckit/extensions/story/story-config.yml`, M `tooling/speckit/extensions/story/scripts/tdd-check.sh`, M `.specify/extensions/story/story-config.yml`, M `.specify/extensions/story/scripts/tdd-check.sh`, M `.specify/extensions/squad/commands/speckit.squad.lens.md`, M `.specify/extensions/squad/.specify-dev/agent-commands/claude/speckit-squad-lens/SKILL.md`.
- [X] T009 [US8] The workflow document: five suites, what selects the new one, its need for a Chromium, the exception, the lenses and units. Needs: T005 to T007. Paths: M `docs/development-workflow.md`.

---

## Phase 2: Foundation — package, literal text, manifest check (US8, base of US2)

**Goal**: the package can be shown and tested by itself; any text is shown literally with marks and copied unchanged;
the manifest check accepts `studio-` for this package only.

**Independent test**: `pnpm --filter @ocelle/studio-rules check` and `pnpm manifest:check` pass; each wrong example of
contracts/manifest-check.md fails.

### Scaffold (one commit, no test file, no behaviour)

- [X] T010 The package with its scripts, settings, an element that renders nothing, the view and intent types of data-model.md and contracts/intents.md, stubs of the modules that the tests of this phase load, `axe-core` 4.14.1 and the lockfile. The package script refuses an empty list of test files. Fields: `studio-rules-screen.status`, `studio-rules-screen.view`, `List.state`, `RulesView.now`, `RulesView.timeZone`, `RuleVersion.state`, `RuleVersion.priority`, `RuleVersion.project`, `RuleVersion.source`, `RuleVersion.answer`, `RuleVersion.publicApproval`, `RuleLink.rule`, `RuleLink.version`, `RuleLink.part`, `Proposal.hasVersionInForce`, `Detail.kind`, `Detail.content`, `Detail.order`, `ProposalDetail.inForce`, `ProposalDetail.clashes[].other`, `ProposalDetail.partly[].other`, `Ending.version`, `Ending.waiting`, `Waiting.version`, `RuleDetail.waiting`, `QuestionDetail.earlierText`, `QuestionDetail.reasons[].decision`, `QuestionDetail.reasons[].sentence`, `Preview.content`, `Preview.order`, `Result.subject`, `Result.action`, `Result.outcome`, `Result.order`, `Refusal.why`, `FieldProblem.problem`, `Session.tab`, `Session.modal`, `Session.shown`, `Session.agreed`, `Session.opener`, `Sent.state`, `Snapshot.detail`, `Snapshot.preview`, `Snapshot.project`, `Modal.is`, `Modal.step`, `Modal.after`, `Draft.project`, `Draft.source`, `Draft.seenVersion`, `Snapshot.publicNow`, `Modal.rule`, `PublicVariant.projects`. Needs: phase 1. Paths: A `packages/studio-rules/package.json`, A `packages/studio-rules/tsconfig.json`, A `packages/studio-rules/custom-elements-manifest.config.mjs`, A `packages/studio-rules/custom-elements.json`, A `packages/studio-rules/src/index.ts`, A `packages/studio-rules/src/types.ts`, A `packages/studio-rules/src/defaults/words.ts`, A `packages/studio-rules/src/logic/hidden.ts`, A `packages/studio-rules/src/logic/dates.ts`, A `packages/studio-rules/src/elements/studio-rules-screen/studio-rules-screen.ts`, A `packages/studio-rules/src/elements/studio-rules-screen/exact-text.ts`, A `scripts/manifest-rules.mjs`, M `package.json`, M `pnpm-lock.yaml`.
- [X] T011 The gallery with its steps (`press`, `fill`, `supply`; `ready` or `failed`), a list of the sent `studio-` events with their content, a way for a test to `supply` data of its own to the page, the self-test pages (a target that is too small, a too-wide row in an open dialog, a step that matches nothing, a sample page for literal text) and the test support: Vite on a free port, Chromium by the order of plan D7, page errors, axe with `target-size`, the measuring of every element that can scroll sideways. Needs: T010. Paths: A `packages/studio-rules/gallery/index.html`, A `packages/studio-rules/gallery/main.ts`, A `packages/studio-rules/gallery/steps.ts`, A `packages/studio-rules/gallery/vite.config.ts`, A `packages/studio-rules/gallery/self-tests/index.ts`, A `packages/studio-rules/test/support/gallery.mjs`.

### Red

- [X] T012 [P] [US2] Hidden characters: each row of the table of pieces; every code point of the properties is marked or is one of the named exceptions; emoji, tag flags, Persian joiners, carriage returns; joining the pieces gives the text (property test); `plainText()`; the names of marks; shortening at 280 units with the three cases of plan D5. On the scaffold the stub marks nothing, so the rows with a mark fail. Needs: T010. Paths: A `packages/studio-rules/test/logic/hidden.test.mjs`.
- [X] T013 [P] Dates from the host's time and zone ("Today, 09:12", "28 December, 15:20", the year if it is another one, midnight in another zone), and the words that FR-026 excludes. On the scaffold the stub gives no date, so each expected date fails; `words.test.mjs` also asserts named sentences, such as "Your sign-in to Kiblet has ended" and "No approved rules yet", which the stub does not have. Needs: T010. Paths: A `packages/studio-rules/test/logic/dates.test.mjs`, A `packages/studio-rules/test/logic/words.test.mjs`.
- [X] T014 [P] [US2] Literal text in the browser: markup adds no element or link; the place of each character and mark for U+202E, U+2066 and a stray U+2069 with a neighbour; a right-to-left text that begins with a hidden character; marks in the accessibility tree; copying from a text, a text area and an input. On the scaffold `exactText()` gives no mark, so the cases with a mark fail; copying from the two fields may pass there. Needs: T011. Paths: A `packages/studio-rules/test/browser/exact-text.test.mjs`.
- [X] T015 [US8] The first part of `every-story.test.mjs`, the support itself: the self-test pages are reported (too small target, too wide row, failed step), a page error (a plain `Error`) fails, no browser fails with a reason and does not skip. These cases pass on the scaffold, so they have no file of their own; T016 makes the file red, in the same red commit. Needs: T011. Paths: A `packages/studio-rules/test/browser/every-story.test.mjs`.
- [X] T016 [US8] The second part of the same file: every story against the catalogue, in both directions and with the expected number (1), in light and dark: `ready`, the visible words, axe, 1280, 900 and 390 pixels. The list of stories is read from the page. On the scaffold there is no story, so the number and the row `screen-reading` fail. Needs: T015. Paths: M `packages/studio-rules/test/browser/every-story.test.mjs`.
- [X] T017 [P] [US8] The rules of the manifest check that need no install, and its five plants; the two old plants stay. The test is in `test:scripts` (the list is changed in T020). On the scaffold the stub reports no problem, so each wrong example fails. Needs: T010. Paths: A `scripts/manifest-rules.test.mjs`, M `gates/plants/manifest/plant.json`, A `gates/plants/manifest/plant-studio-events.ts.plant`.
- [X] T018 [P] [US2] The two stylelint plants of plan D5: the exception in another file, another value in the same file. Needs: T010. Paths: M `gates/plants/stylelint/plant.json`, A `gates/plants/stylelint/plant-exact-elsewhere.ts.plant`.

### Green

- [X] T019 [US2] `pieces`, `plainText`, shortening, dates and words. Needs: T012, T013. Paths: M `packages/studio-rules/src/logic/hidden.ts`, M `packages/studio-rules/src/logic/dates.ts`, M `packages/studio-rules/src/defaults/words.ts`.
- [X] T020 [US8] The manifest check with its table of packages; `manifest:generate` makes both manifests; the new test in `test:scripts`. The results for mission-ui stay the same. Needs: T017. Paths: M `scripts/check-manifest.mjs`, M `scripts/manifest-rules.mjs`, M `package.json`.
- [X] T021 [US2] `exactText()`, marks, direction boxes and the copy listener; stylelint exception E-47. Needs: T014, T018, T019. Paths: M `packages/studio-rules/src/elements/studio-rules-screen/exact-text.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/studio-rules-screen.ts`, M `stylelint.config.mjs`.
- [X] T022 [US7] The state "the rules are being read" with its story and fixture (catalogue, phase 2). Needs: T015, T016. Paths: M `packages/studio-rules/src/defaults/words.ts`, A `packages/studio-rules/src/elements/studio-rules-screen/state-parts.ts`, A `packages/studio-rules/src/elements/studio-rules-screen/fixtures.ts`, A `packages/studio-rules/src/elements/studio-rules-screen/screen.stories.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/studio-rules-screen.ts`.
- [X] T023 [US8] The package's README, and the repository's: prefix and manifest of each package, "Add an element". The rule for the lit pins names the package. eslint, stylelint, no-I/O, data-driven, manifest and hygiene pass; the legs `manifest` and `stylelint` of the gate proof pass locally. Needs: T019 to T022. Paths: A `packages/studio-rules/README.md`, M `README.md`, M `docs/ci.md`.

---

## Phase 3: Read a waiting rule and answer it (US1, US2, US7)

**Goal**: the mosaic with three tabs, the modal of a waiting rule with everything a yes covers, approve and reject, and
the states of the whole screen.

**Independent test**: with the keyboard alone, open a waiting rule, read it, approve it; the two events have the exact
content and the focus is where FR-034 says.

**Rule for the later results**: `step` treats every result that this phase does not present yet (proof, no proof,
refused, lost) so that no yes is offered; phase 4 adds their sentences and actions.

### Scaffold

- [x] T024 Stubs of the modules that the tests of this phase load. Needs: phase 2. Paths: A `packages/studio-rules/src/logic/session.ts`, A `packages/studio-rules/src/logic/differences.ts`, A `packages/studio-rules/src/logic/publicreach.ts`, A `packages/studio-rules/src/logic/count.ts`.

### Red

- [x] T025 [P] [US1] The step function for P: opening, approve and reject with exact content and `shown`; the confirmation; two quick presses; a press in the moment of a change; closing sends nothing; `stored` in an open and a closed modal; each action of FR-013 that stays in the screen gives no intent; rows 1, 2, 3, 8 to 15 of the answer table for P; in row 14 "Read it again" sends `studio-rules-open-item` and is not offered while the preview is being read; a private project of the preview becomes public while the modal is open and the preview stays the same: no yes until "Go on with the new state"; it is private again before that: no change is left; after that: a new change; the same with the same content under a new number, which the next yes then names; the exact intents of "Try again", "Check the address" and "Sign in again"; ending of `signed-out`, also with `offline` between. Needs: T024. Paths: A `packages/studio-rules/test/logic/session-proposal.test.mjs`.
- [x] T026 [P] [US2] Differences and snapshots: another order of kinds or files is none; a change of any other part is one, also only the preview, and also only `Snapshot.publicNow` (each of `false`, `true` and `null` to another); `Snapshot.publicNow` is no difference while the shown preview has no content, and is one when the same content comes back with another value; a preview without content; what `agreed` takes over; a change while closed. One assertion prints `plant check: an answer was offered for a changed state` when it fails (contracts/ci-gate.md). On the scaffold `sameItem` always gives the same answer, so the cases of the other answer fail. Needs: T024. Paths: A `packages/studio-rules/test/logic/differences.test.mjs`.
- [x] T027 [P] [US2] The public statement and what public projects lose, with both cases of SPEC-3-01; the count of waiting items with "not known". On the scaffold `carriesStatement` is always false, `publicLoss` always empty and `waitingCount` always `null`: in each of the two files the cases with another result fail. Needs: T024. Paths: A `packages/studio-rules/test/logic/publicreach.test.mjs`, A `packages/studio-rules/test/logic/count.test.mjs`.
- [x] T028 [P] [US1] The mosaic: three, two and one columns, the span of a high-priority tile, the order on the page, of reading and of Tab; only P0 comes first, an unknown priority keeps its place. The message of a wrong number of columns is `plant check: wrong number of columns`. On the scaffold there is no mosaic, so the number of columns fails, not only a wait for a tile. Needs: T024. Paths: A `packages/studio-rules/test/browser/layout.test.mjs`.
- [x] T029 [P] [US1] The waiting rule in the browser: the keyboard path of SC-001; the exact events, bubbling and composed; every field of FR-006; the accessible name of a tile; the tags of a tile, each present and absent: high priority, public project, "New", "Changes a rule", "Check the text"; neither "New" nor "Changes a rule" when `Proposal.hasVersionInForce` is `null`; no digits of equal width (computed `font-variant-numeric`) for a rule text and for the date of a tile, the list of facts is the recorded gap (FR-027); an unknown priority shown as it is; the events of "Try again", "Check the address" and "Sign in again", each once with exact content; a click outside; the content of each case of US2. Needs: T024. Paths: A `packages/studio-rules/test/browser/proposal.test.mjs`.
- [x] T030 [P] [US7] Focus and announcements for what this phase shows: each row of the two focus tables that applies, with and without reduced motion, never on `body`; each announced state of plan D15 that applies. On the scaffold only the state of phase 2 exists: in `focus.test.mjs` each row that names a target fails, in `announce.test.mjs` "Kiblet does not answer" fails; "never on `body`" and the first reading alone would not be enough. Needs: T024. Paths: A `packages/studio-rules/test/browser/focus.test.mjs`, A `packages/studio-rules/test/browser/announce.test.mjs`.
- [x] T031 [P] The 41 rows of phase 3 of the catalogue; expected number 42. Needs: T024. Paths: M `packages/studio-rules/test/browser/every-story.test.mjs`.

### Green

- [x] T032 [US2] Differences, public reach and the count. Fields: `studio-rules-screen.status`, `studio-rules-screen.view`, `List.state`, `RuleVersion.project`, `RuleVersion.publicApproval`, `ProposalDetail.inForce`, `Ending.version`, `Detail.content`, `Detail.order`, `Preview.content`, `Preview.order`, `Snapshot.detail`, `Snapshot.preview`, `Snapshot.project`, `Snapshot.publicNow`. Needs: T026, T027. Paths: M `packages/studio-rules/src/logic/differences.ts`, M `packages/studio-rules/src/logic/publicreach.ts`, M `packages/studio-rules/src/logic/count.ts`, M `packages/studio-rules/src/index.ts`.
- [x] T033 [US1] The step function for P and for the whole screen. Fields: `studio-rules-screen.status`, `studio-rules-screen.view`, `List.state`, `RuleVersion.state`, `Detail.kind`, `Detail.content`, `Detail.order`, `ProposalDetail.inForce`, `ProposalDetail.clashes[].other`, `ProposalDetail.partly[].other`, `Ending.version`, `Ending.waiting`, `Waiting.version`, `Preview.content`, `Preview.order`, `Result.subject`, `Result.action`, `Result.outcome`, `Result.order`, `Session.tab`, `Session.modal`, `Session.shown`, `Session.agreed`, `Session.opener`, `Sent.state`, `Snapshot.detail`, `Snapshot.preview`, `Modal.is`, `Modal.step`, `Snapshot.publicNow`, `Modal.rule`. Needs: T025, T032. Paths: M `packages/studio-rules/src/logic/session.ts`.
- [x] T034 [US1] The mosaic with tabs, tiles, messages above the tabs, and the states of US7. Needs: T028, T033. Paths: A `packages/studio-rules/src/elements/studio-rules-screen/mosaic-layout.ts`, A `packages/studio-rules/src/elements/studio-rules-screen/mosaic-parts.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/state-parts.ts`, M `packages/studio-rules/src/defaults/words.ts`.
- [x] T035 [US2] The modal of a waiting rule: facts, warnings, differences, clashes, endings, replaced parts, public reach, what is lost, the confirmation, and what each row offers. Needs: T029, T033. Paths: A `packages/studio-rules/src/elements/studio-rules-screen/proposal-parts.ts`, M `packages/studio-rules/src/defaults/words.ts`.
- [x] T036 [US1] The element: properties, rendering, the intents with literal names, focus, announcements; the manifest. Needs: T030, T034, T035. Paths: M `packages/studio-rules/src/elements/studio-rules-screen/studio-rules-screen.ts`, M `packages/studio-rules/custom-elements.json`.
- [x] T037 The stories and fixtures of phase 3. Needs: T031, T036. Paths: M `packages/studio-rules/src/elements/studio-rules-screen/fixtures.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/screen.stories.ts`, A `packages/studio-rules/src/elements/studio-rules-screen/mosaic.stories.ts`, A `packages/studio-rules/src/elements/studio-rules-screen/proposal.stories.ts`, A `packages/studio-rules/src/elements/studio-rules-screen/characters.stories.ts`.
- [x] T038 `check` is timed and the time is reported with the machine; all lint gates, manifest and hygiene pass. Needs: T032 to T037. Paths: none.

**After the review (orchestrator)**: pictures of RUL-02, RUL-03, RUL-04, RUL-11 and RUL-12 in light, dark and at 390
pixels next to the mockups go to the operator (SC-008). The operator's answer is recorded, with the operator's id and
the time as in approvals.md and with the commit that was shown, in
`specs/030-kiblet-rules-screens/reviews/pictures.md`.

---

## Phase 4: When it does not go as planned, and approved rules (US3, US4)

**Goal**: every answer state is shown truthfully and never leads to a second or a wrong yes; approved rules can be read,
stopped and given to public projects.

**Independent test**: drive one modal through each answer state and count the events; use each action of an approved
rule.

### Red

- [x] T039 [P] [US3] The answer states for P: rows 1 to 8 and each result of "What a refusal adds" with rows 11 to 15; when each result stops deciding; `order`, with a late detail from before a loss; a newer version, open and closed, with the cases named in data-model.md; an unknown `is` or `why`; results at the first appearance. Needs: phase 3. Paths: A `packages/studio-rules/test/logic/session-answers.test.mjs`.
- [x] T040 [P] [US3] Results after closing: message, tag, opening from the message, more than one message, another modal open, no tabs shown, the focus only when its tile is gone. Needs: phase 3. Paths: A `packages/studio-rules/test/logic/session-messages.test.mjs`.
- [x] T041 [P] [US4] The step function for R and U: stop with its confirmation; the public question after an approval and from an approved rule; exact content and `shown`; "Private projects only" and "Not now" send nothing; a changed, missing or unread preview; a private project of the preview becomes public while the modal is open and the preview stays the same: no yes until "Go on with the new state"; it is private again before that: no change is left; after that: a new change; the same with the same content under a new number, which the next yes then names; a loss in U; the answer table for R: rows 1 to 13 and 15, an approved rule reaches row 15; for U: rows 1 to 11, 14 and 15, of which 9 and 10 only with details; in row 14 "Read it again" sends `studio-rule-read-public-preview` and is not offered while the preview is being read. Needs: phase 3. Paths: A `packages/studio-rules/test/logic/session-rule.test.mjs`.
- [x] T042 [P] [US3] In the browser: no password field in any state; the sentence and actions of each refusal; two equal refusals are both announced; a message waits for the open modal; the focus rows that this phase adds. Needs: phase 3. Paths: A `packages/studio-rules/test/browser/answers.test.mjs`, M `packages/studio-rules/test/browser/focus.test.mjs`, M `packages/studio-rules/test/browser/announce.test.mjs`.
- [x] T043 [P] [US4] In the browser: tiles and modal of approved rules, the stop confirmation, the public-projects modal with variants; a private project, found by its `id`, is apart, also if a public one has the same name; an `id` that is not in `view.projects` is in the ordinary list and is not called private; the warning and the marks of FR-009 for each field of an approved rule and of a public preview, also if only Kiblet names the field. Needs: phase 3. Paths: A `packages/studio-rules/test/browser/rule.test.mjs`.
- [x] T044 [P] The 39 rows of phase 4 of the catalogue (two came with review round 1); expected number 81. Needs: phase 3. Paths: M `packages/studio-rules/test/browser/every-story.test.mjs`.

### Green

- [x] T045 [US3] All answer states, their ends, newer versions and messages in the step function. Fields: `RuleVersion.answer`, `Detail.content`, `Detail.order`, `Preview.order`, `Result.subject`, `Result.action`, `Result.outcome`, `Result.order`, `Refusal.why`, `Session.modal`, `Session.agreed`, `Sent.state`, `Snapshot.detail`, `Snapshot.preview`. Needs: T039, T040. Paths: M `packages/studio-rules/src/logic/session.ts`, A `packages/studio-rules/src/logic/state.ts`, A `packages/studio-rules/src/logic/offers.ts`, A `packages/studio-rules/src/logic/messages.ts`, A `packages/studio-rules/src/logic/results.ts`, A `packages/studio-rules/src/logic/modal.ts`, A `packages/studio-rules/src/logic/arrival.ts`, M `packages/studio-rules/src/logic/differences.ts`, M `packages/studio-rules/src/types.ts`, M `packages/studio-rules/README.md`.
- [x] T046 [US4] R and U in the step function. Fields: `RuleVersion.state`, `RuleVersion.answer`, `RuleVersion.publicApproval`, `RuleDetail.waiting`, `Waiting.version`, `Detail.kind`, `Detail.content`, `Preview.content`, `Preview.order`, `Result.subject`, `Result.action`, `Snapshot.detail`, `Snapshot.preview`, `Modal.is`, `Modal.step`, `Modal.after`, `Snapshot.publicNow`. Needs: T041, T045. Paths: M `packages/studio-rules/src/logic/session.ts`, M `packages/studio-rules/src/logic/offers.ts`, M `packages/studio-rules/src/logic/results.ts`, M `packages/studio-rules/src/logic/differences.ts`, M `packages/studio-rules/src/logic/publicreach.ts`.
- [x] T047 [US3] The sentences and actions of each state in the modal and above the tabs, with their focus and announcements. Needs: T042, T045. Paths: M `packages/studio-rules/src/elements/studio-rules-screen/studio-rules-screen.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/state-parts.ts`, A `packages/studio-rules/src/elements/studio-rules-screen/content-parts.ts`, A `packages/studio-rules/src/elements/studio-rules-screen/answer-parts.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/proposal-parts.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/mosaic-parts.ts`, M `packages/studio-rules/src/defaults/words.ts`, M `packages/studio-rules/src/logic/hidden.ts`.
- [x] T048 [US4] Approved rules, their tiles and modal, and the public-projects modal, with warnings and marks; their intents and the manifest. Fields: `PublicVariant.projects`. Needs: T043, T046, T047. Paths: M `packages/studio-rules/src/elements/studio-rules-screen/mosaic-parts.ts`, M `packages/studio-rules/src/defaults/words.ts`, A `packages/studio-rules/src/elements/studio-rules-screen/rule-parts.ts`, A `packages/studio-rules/src/elements/studio-rules-screen/public-parts.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/content-parts.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/studio-rules-screen.ts`, M `packages/studio-rules/custom-elements.json`.
- [x] T049 The stories and fixtures of phase 4. Needs: T044, T047, T048. Paths: M `packages/studio-rules/src/elements/studio-rules-screen/fixtures.ts`, A `packages/studio-rules/src/elements/studio-rules-screen/answers.stories.ts`, A `packages/studio-rules/src/elements/studio-rules-screen/rule.stories.ts`, A `packages/studio-rules/src/elements/studio-rules-screen/public.stories.ts`.

**After the review (orchestrator)**: pictures of RUL-06, RUL-07 and RUL-08 and of the answer states in light, dark and
at 390 pixels next to the mockups go to the operator (SC-008). The operator's answer is recorded, with the operator's
id and the time as in approvals.md and with the commit that was shown, in
`specs/030-kiblet-rules-screens/reviews/pictures.md`.

---

## Phase 5: Forms and questions (US5, US6)

**Goal**: a rule can be written or changed without losing what was written and without a second save; questions can be
answered.

**Independent test**: fill in the form for a new, a waiting and an approved rule and check each event; use both answers
of a question.

### Scaffold

- [x] T050 The stub of the form module, and the test helpers and data that only this phase needs, for forms and for questions. They are new files. The files that `test/support/` has already get no new names: a test on the base that imports such a name stops with a syntax error and shows nothing (phase 4, R1-01). Needs: phase 4. Paths: A `packages/studio-rules/src/logic/form.ts`, A `packages/studio-rules/test/support/forms.mjs`, A `packages/studio-rules/test/support/questions.mjs`. The browser tests run up to six files side by side (plan D10); `check` is timed before and after. The model of the answers gets an option for a loss that ends without an answer. Paths too: M `packages/studio-rules/package.json`, M `packages/studio-rules/test/support/answers-model.mjs`, M `packages/studio-rules/test/support/answers-run.mjs`.

### Red

T051 to T056 take what is new for them from the new support files of T050 and change no file in `test/support/`. They call
these helpers inside the tests, not while the file loads, so that each file reaches a failed assertion on the scaffold.

- [x] T051 [P] [US5] Drafts and content: the complete rule in the intent; empty fields; source and links unchanged; carriage returns; kinds that do not fit; free kinds and files one per line; the public statement and what is lost; the check for hidden characters and an edit after it. On the scaffold the stub gives no draft and no content, so the complete rule in the intent fails. Needs: T050. Paths: A `packages/studio-rules/test/logic/form.test.mjs`.
- [x] T052 [P] [US5] The step function for F: rows 1 to 6, 9 to 11, 13 and 15; changed data and a project that became public; a save on its way, refused, lost, not stored, not checked; field problems; "separate yes"; a newer version keeps the draft; a form opened again from the message; no saving while a text of a version that saving ends, or of one that waits there, is missing (row 13); no second save; a lost save that the check finds stored opens the question about public projects, if they still need a yes; "Write it as a new rule"; the message after a save says what the one after an approval says (data-model.md, "Messages"). Needs: T050. Paths: A `packages/studio-rules/test/logic/session-form.test.mjs`.
- [x] T053 [P] [US6] The step function for Q: both answers with `seen`; a changed record; answered elsewhere; lost and gone; a message about a question opens the question and names it in the intent; rows 1 to 5, 7 to 11 and 15 of the answer table; what is known of a question stays known; a loss that ends without an answer, for P, R, U and Q. Needs: T050. Paths: A `packages/studio-rules/test/logic/session-question.test.mjs`, M `packages/studio-rules/test/logic/session-messages.test.mjs`, M `packages/studio-rules/test/logic/session-answers.test.mjs`, M `packages/studio-rules/test/logic/session-rule.test.mjs`.
- [x] T054 [P] [US5] The form in the browser: labels, the choice of the project with public projects named as public (FR-021), errors at their field, the group of kinds with its name, error and focus, fields locked while a save is on its way, closing with written text; before saving, with their full text: other rules that saving ends, what waits in them, the version that waits for a changed approved rule, and that a changed proposal goes away (FR-036); the focus and announcement rows that this phase adds. Needs: T050. Paths: A `packages/studio-rules/test/browser/form.test.mjs`, M `packages/studio-rules/test/browser/focus.test.mjs`, M `packages/studio-rules/test/browser/announce.test.mjs`, M `packages/studio-rules/test/browser/answers.test.mjs`, M `packages/studio-rules/test/browser/rule.test.mjs`, M `packages/studio-rules/test/browser/says.test.mjs`.
- [x] T055 [P] [US6] Questions in the browser: tiles, modal, the earlier text, the exact events; the warning and the marks of FR-009 for the title, the text, the earlier text, each reason and the file, also if only Kiblet names the field. Needs: T050. Paths: A `packages/studio-rules/test/browser/question.test.mjs`.
- [x] T056 [P] The 38 rows of phase 5 of the catalogue; expected number 119. The completeness check: a fixed list of spec.md with every acceptance scenario (each of its states one by one), every FR-029 fixture, every refusal of FR-020, every state of FR-021 and every Edge Case, each with the ids of the rows that show it, or with the reason why it has no row: an action, a check (US8), or a condition with the test file that covers it; an id without a row, or an entry without ids and reason, fails. If a state is missing, the implementer stops and tells the orchestrator before the catalogue is changed. Needs: T050. Paths: M `specs/030-kiblet-rules-screens/contracts/story-catalogue.md`, M `packages/studio-rules/test/browser/every-story.test.mjs`.

### Green

- [x] T057 [US5] The form module, and F in the step function. Fields: `RuleVersion.source`, `RuleLink.rule`, `RuleLink.version`, `RuleLink.part`, `ProposalDetail.inForce`, `Ending.version`, `Waiting.version`, `RuleDetail.waiting`, `Result.subject`, `Result.action`, `Result.outcome`, `Refusal.why`, `FieldProblem.problem`, `Snapshot.detail`, `Snapshot.project`, `Modal.is`, `Modal.step`, `Draft.project`, `Draft.source`, `Draft.seenVersion`, `Modal.rule`. First, without a change of behaviour, the record of what was read moves from `tocome.ts` into a module of its own; the words import it, never the other way (phase 4, ARCH-021). A loss that ends without an answer says so (data-model.md; phase 4, R6-01). Needs: T051, T052. Paths: A `packages/studio-rules/src/logic/known.ts`, A `packages/studio-rules/src/logic/formstep.ts`, A `packages/studio-rules/src/logic/saves.ts`, M `packages/studio-rules/src/logic/form.ts`, M `packages/studio-rules/src/logic/session.ts`, M `packages/studio-rules/src/logic/state.ts`, M `packages/studio-rules/src/logic/offers.ts`, M `packages/studio-rules/src/logic/messages.ts`, M `packages/studio-rules/src/logic/results.ts`, M `packages/studio-rules/src/logic/tocome.ts`, M `packages/studio-rules/src/logic/modal.ts`, M `packages/studio-rules/src/logic/arrival.ts`, M `packages/studio-rules/src/logic/differences.ts`, M `packages/studio-rules/src/logic/publicreach.ts`, M `packages/studio-rules/src/types.ts`.
- [x] T058 [US6] Q in the step function. A message about a question opens the question; until now it would open the modal of a waiting rule. Fields: `Detail.kind`, `Detail.content`, `Detail.order`, `Result.subject`, `Result.action`, `Result.outcome`, `Refusal.why`, `Session.agreed`, `Snapshot.detail`, `Modal.is`. Needs: T053, T057. Paths: M `packages/studio-rules/src/logic/session.ts`, M `packages/studio-rules/src/logic/state.ts`, M `packages/studio-rules/src/logic/offers.ts`, M `packages/studio-rules/src/logic/results.ts`, M `packages/studio-rules/src/logic/tocome.ts`, M `packages/studio-rules/src/logic/modal.ts`, M `packages/studio-rules/src/logic/arrival.ts`, M `packages/studio-rules/src/logic/differences.ts`.
- [x] T059 [US5] The form with its fields, toggles, check, states and intents, and the ways into it ("Add a rule", "Change the text", "Write it as a new rule", a message). Needs: T054, T057. Paths: M `packages/studio-rules/src/elements/studio-rules-screen/mosaic-parts.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/state-parts.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/proposal-parts.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/rule-parts.ts`, A `packages/studio-rules/src/elements/studio-rules-screen/form-parts.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/content-parts.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/answer-parts.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/studio-rules-screen.ts`, M `packages/studio-rules/src/defaults/words.ts`, M `packages/studio-rules/custom-elements.json`.
- [x] T060 [US6] Questions: tiles, modal, intent, with warnings and marks. Needs: T055, T058. Paths: A `packages/studio-rules/src/elements/studio-rules-screen/question-parts.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/mosaic-parts.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/content-parts.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/answer-parts.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/studio-rules-screen.ts`, M `packages/studio-rules/src/defaults/words.ts`, M `packages/studio-rules/custom-elements.json`.
- [x] T061 The stories and fixtures of phase 5; `check` is timed and reported with the machine. Needs: T056, T059, T060. Paths: M `packages/studio-rules/src/elements/studio-rules-screen/fixtures.ts`, A `packages/studio-rules/src/elements/studio-rules-screen/form.stories.ts`, A `packages/studio-rules/src/elements/studio-rules-screen/question.stories.ts`.

**After the review (orchestrator)**: pictures of RUL-09 and RUL-10 in light, dark and at 390 pixels next to the mockups
go to the operator (SC-008). The operator's answer is recorded, with the operator's id and the time as in approvals.md
and with the commit that was shown, in `specs/030-kiblet-rules-screens/reviews/pictures.md`. Phase 6 starts only after
the operator has seen the pictures of phases 3 to 5 (T071).

---

## Phase 6: Proof — the CI gate, hard conditions, records (US8, all)

**Goal**: CI protects the screens with a gate that is proven to fail; the conditions that are easy to forget are tested;
gaps and limits are written down.

**Independent test**: `node scripts/gate-proof.mjs leg --gate studio-rules` and `… coverage` pass; the hygiene gate
passes.

### Before the red commit

- [X] T071 Check that `specs/030-kiblet-rules-screens/reviews/pictures.md` has the operator's answer, with the operator's id and the time as in approvals.md and with the commit that was shown, for the pictures of phase 3, of phase 4 and of phase 5 (SC-008). If one is missing, stop and report it; no other task of this phase starts. Needs: phase 5. Paths: none.

### Red

- [X] T062 [P] [US8] The exact list of active gates holds `studio-rules`; the browser step of the shared proof job runs only for it. The gate's three plants. Needs: T071. Paths: M `scripts/gate-proof/gate-proof.test.mjs`, A `gates/plants/studio-rules/plant.json`, A `gates/plants/studio-rules/plant-type.stories.ts.plant`.
- [X] T063 [P] 320 × 256 pixels for the mosaic, the longest modal (`fixture-very-long-text`) and the form; data that no story has is supplied through the page (`supply`): nothing scrolls sideways, Tab reaches every action, whose whole box is in view. Needs: T071. Paths: A `packages/studio-rules/test/browser/reflow.test.mjs`.
- [X] T064 [P] 200 % text: nothing overlaps or is cut off. Forced colours: focus, selected tab, warnings and marks can be told apart. Reduced motion: nothing moves. 10,000 characters in a text, a word and a project name; 50 kinds, paths and links; the test supplies these data through the page (`supply`), no story is added. Needs: T071. Paths: A `packages/studio-rules/test/browser/conditions.test.mjs`.
- [X] T065 [P] All intents together: each row of contracts/intents.md exactly once with exact content; every action that stays in the screen gives zero `studio-` events. Two small changes of the tests of phase 5 (R3-01): the test "Q: whatever changed in the question" counts its cases, and a press on a disabled control fails in `playHere()` and `playAll()` (the support file goes into a commit of its own before the red commit). Needs: T071. Paths: A `packages/studio-rules/test/browser/intents.test.mjs`, M `packages/studio-rules/test/browser/new-state.test.mjs`, M `packages/studio-rules/test/support/screen.mjs`.

T063 to T065 may pass at once where earlier phases already meet them. Such a test is a guard: the red commit says so,
and at least T062 fails, by its assertion on the list of active gates. This is usable red: the phase has no scaffold,
and the three files import only the test support, which exists when the phase starts, so on base they pass or fail by
an assertion and `moduleRed` is not needed.

### Green

- [X] T066 [US8] The gate: job, matrix entry, browser step, `all.needs`, the schema's list. The local proof leg passes; the timeouts are about twice the measured times; if a goal of contracts/ci-gate.md is missed, the cuts of plan D10 are made in their order. Needs: T062. Paths: M `.github/workflows/ci.yml`, M `kitty-specs/storybook-scaffold-01M3SYDA/contracts/gate-proof-record.schema.json`.
- [X] T067 What T063 to T065 find, in the files where the fault is. Needs: T063 to T065. Paths: M `packages/studio-rules/src/elements/studio-rules-screen/studio-rules-screen.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/exact-text.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/mosaic-layout.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/mosaic-parts.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/proposal-parts.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/rule-parts.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/public-parts.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/question-parts.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/form-parts.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/state-parts.ts`, M `packages/studio-rules/src/defaults/words.ts`, M `packages/studio-rules/src/logic/session.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/answer-parts.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/change-parts.ts`, M `packages/studio-rules/src/elements/studio-rules-screen/content-parts.ts`, M `packages/studio-rules/src/logic/form.ts`, M `packages/studio-rules/src/logic/formstep.ts`, M `packages/studio-rules/src/logic/saves.ts`, M `packages/studio-rules/src/logic/offers.ts`, M `packages/studio-rules/src/logic/state.ts`.
- [X] T068 [P] The record of component gaps, with the digits of equal width in the list of facts (FR-027), linked from the design README, which also states that the password is typed in the desktop host's window. Needs: T071. Paths: A `docs/design/rules/component-gaps.md`, M `docs/design/rules/README.md`.
- [X] T069 [P] [US8] The gate in the documents: what it checks, its time, the browser whose bytes are not checked, the condition for the return of `visual`, what is not checked. Needs: T066. Paths: M `docs/ci.md`, M `README.md`.
- [ ] T070 The final checks at the last commit, each named as passed, failed or not run: `check`, all active gates that can run locally, the proof legs that changed, hygiene, and the command of quickstart.md "What must not have changed", which also shows that gates/dormant.json is unchanged (FR-033). Its output and the commit are in the report of the phase (SC-009). The report also has the four exceptions of plan.md "Complexity Tracking", each with scope, reason and end, for the text of the pull request; no pull request is made here. Needs: T066 to T069. Paths: none.

---

## Dependencies

Phase 1 → 2 → 3 → 4 → 5 → 6. Phases 3 to 5 share `session.ts` and the element, so they do not run beside each other.
Within a phase: scaffold, red, green. The first useful result for the operator is phase 3.

## Coverage

| Requirement | Tasks |
|---|---|
| FR-001 | T029, T031, T034, T048, T060 |
| FR-002 | T027, T032 |
| FR-003 | T028, T034 |
| FR-004 | T029, T034 |
| FR-005 | T028, T034, T068 |
| FR-006 | T029, T035 |
| FR-007 | T014, T021 |
| FR-008 | T012, T019 |
| FR-009 | T012, T014, T029, T035, T043, T048, T051, T055, T059, T060 |
| FR-010 | T031, T035 |
| FR-011 | T012, T019, T021 |
| FR-012 | T014, T021 |
| FR-013 | T025, T029, T033, T036, T041, T046, T048, T052, T053, T059, T060, T065 |
| FR-014 | T027, T032, T051, T057 |
| FR-015 | T039, T045, T047, T052, T057 |
| FR-016 | T025, T033, T041, T046 |
| FR-017 | T025, T026, T032, T033, T041, T046 |
| FR-018 | T039, T040, T045, T047, T052, T057 |
| FR-019 | T042, T047 |
| FR-020 | T039, T042, T045, T047, T052, T053, T057, T058 |
| FR-021 | T051, T054, T057, T059 |
| FR-022 | T051, T052, T057, T059 |
| FR-023 | T051, T052, T054, T057, T059 |
| FR-024 | T010, T013, T019, T023 |
| FR-025 | T021, T023, T068 |
| FR-026 | T013, T019 |
| FR-027 | T029, T068 |
| FR-028 | T016, T028, T030, T036, T042, T063, T064, T067 |
| FR-029 | T016, T022, T031, T037, T044, T049, T056, T061 |
| FR-030 | T017, T020 |
| FR-031 | T001 to T011, T015, T062, T066, T069 |
| FR-032 | T070 |
| FR-033 | T017, T020, T070 |
| FR-034 | T030, T036, T042, T047, T054, T059 |
| FR-035 | T043, T048, T055, T060 |
| FR-036 | T041, T043, T046, T048, T052, T054, T057, T059 |
| FR-037 | T041, T043, T046, T048 |
| FR-038 | T051, T052, T057 |
| FR-039 | T022, T025, T031, T033, T034 |
| FR-040 | T027, T032, T035, T041, T048, T051, T059 |
| SC-001 | T029, T036 |
| SC-002 | T025, T029, T041, T052, T053, T065 |
| SC-003 | T012, T014, T031, T037 |
| SC-004 | T025, T026, T039, T041, T052, T053 |
| SC-005 | T011, T016, T031, T044, T056 |
| SC-006 | T011, T016, T063, T067 |
| SC-007 | T017, T020, T070 |
| SC-008 | T071 |
| SC-009 | T070 |
