# Feature Specification: The Rules screens, a mosaic with one modal per rule

**Feature Branch**: `claude/kiblet-rules-screens`

**Created**: 2026-12-30

**Status**: Draft

**Input**: Triage 030 (`triage/030-kiblet-rules-screens.md`, approved), issue #190 of epic #187: "build the Rules
screens RUL-02-04 and RUL-06-12 (mosaic with three tabs, one modal per item, add and change forms) as `studio-` Lit
elements on `@ocelle/*` only, with TypeScript view types and made-up fixtures in the screens' package, data in through
properties and one exact `studio-` intent per action out; no password field, no I/O, and no change under `crates/`,
`apps/desktop`, `apps/dashboard`, Cargo files or `packages/mission-shell` (generated typings included); extend the
manifest gate narrowly, test-first with a plant; the plan proposes one isolated way to show and test only these
screens; missing library elements become recorded component gaps."

## Context

Kiblet is a separate server that keeps the rules coding agents follow. Agents propose rules; nothing counts until a
person says yes. These screens are where that person reads a proposal and answers it. This feature builds the screens
with made-up data. Nothing is connected: a host gives the screens data and receives what the person wants to do.

The approved mockups are in [`docs/design/rules/`](../../docs/design/rules/README.md). They fix layout and wording.
This spec says where the screens differ from them on purpose (see "Differences from the mockups"). The meanings come
from Kiblet's owner interface (`openapi/owner.yaml`, branch `feat/kiblet-approval`, commit `72fabc3`).

**Words used here.** An *item* is a waiting version of a rule, an approved rule, or a question about a decision
record. A *version* is one numbered wording of a rule; its text never changes. An *intent* is the message a screen
sends to its host for one action of the person. A *yes* is any action that gives agents something new: approve, save
and approve, give to public projects, and "Yes, it is decided".

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Read a waiting rule and answer it (Priority: P1)

A person sees which rules wait, opens one, reads exactly what they would say yes to, and approves or rejects it.

**Why this priority**: This is the purpose of the screens. Everything else supports it.

**Independent Test**: Show the mosaic with waiting fixtures. With the keyboard alone, open a tile, read it, approve
it, and check the one intent that was sent and where the focus is afterwards.

**Acceptance Scenarios**:

1. **Given** five waiting rules of which one has high priority, **When** the mosaic is shown, **Then** the tab
   "Waiting for you" shows 5, the high-priority rule is the first tile, and the reading order, the tab order and the
   order on the page are the same.
2. **Given** the mosaic, **When** the person opens a tile with the keyboard, **Then** a modal shows the exact text,
   the reason, where the rule counts and whether that project is public, priority, kinds of work, files, who proposed
   it, when, and where it comes from.
3. **Given** an open waiting rule, **When** the person approves it, **Then** exactly one approve intent is sent. It
   names the version on the screen and says whether the person was shown that the rule is for one public project.
4. **Given** an approve intent was sent, **When** the host reports success, **Then** the modal closes, a short message
   says that the rule is approved, and the focus is on the next tile, or on the selected tab if no tile is left.
5. **Given** an open waiting rule, **When** the person chooses Reject, **Then** a confirmation shows the text and says
   that a rejection cannot be taken back. Only the confirmation sends the reject intent.
6. **Given** any open modal, **When** the person closes it with Escape, the close button, or a click outside, **Then**
   no intent is sent and the focus is on the tile that opened it.
7. **Given** no waiting rule, **When** the tab "Waiting for you" is shown, **Then** the empty state of RUL-11 is shown
   and its button opens the tab "Approved".

---

### User Story 2 - See everything a yes would cover (Priority: P1)

Before a yes the person sees hidden characters, what changes, what ends, what clashes, and who can read it.

**Why this priority**: A yes to something the person did not see is the worst failure of these screens.

**Independent Test**: Open one fixture for each case and compare what the screen shows with the fixture's data.

**Acceptance Scenarios**:

1. **Given** a rule whose text is `<b>x</b>`, **When** it is shown in a tile and in the modal, **Then** exactly these
   characters are visible, nothing is bold, and nothing in any text from Kiblet is a link.
2. **Given** a text with a zero-width space, **When** the modal opens, **Then** a warning is shown before the text and
   a named mark is at the place of the character. The tile says "Check the text".
3. **Given** one fixture each for a control character, a blank sign, and unusual spaces in a row, **When** the modal
   opens, **Then** each gets the same warning and a named mark at its place.
4. **Given** a text with a long row of ordinary spaces and one with tabs, **When** the modal opens, **Then** the row
   and the tabs are visible with their number, and no warning about hidden characters is shown for them alone.
5. **Given** a hidden character in the reason, the source, a file path or the named part of a link, **When** the modal
   opens, **Then** the warning names that field and the mark is in that field.
6. **Given** Kiblet names a field with hidden characters and the screen finds none there, **When** the modal opens,
   **Then** the warning is still shown, names the field, and says that Studio could not mark the place.
7. **Given** a waiting version of a rule that has a version in force, **When** the modal opens, **Then** it shows the
   text now and the text after the yes, and for every other field that differs the value now and after.
8. **Given** a version that goes against another rule, **When** the modal opens, **Then** it shows that rule's text and
   says that both would count.
9. **Given** a yes would end versions of other rules, **When** the modal opens, **Then** each of them is shown with its
   full text under a heading that says the yes ends them.
10. **Given** a rule for one public project, **When** the modal opens, **Then** it says that the project is public, that
    everyone can read the rule there, and, if the rule has a source, that the source is left out.
11. **Given** a right-to-left text next to left-to-right facts, **When** the modal opens, **Then** the text has its own
    direction and does not reorder anything around it.

---

### User Story 3 - The answer does not go as planned (Priority: P1)

The rule changes while it is open, the answer is lost, Kiblet refuses it, or a fresh proof is needed. The person always
knows what happened and never says yes twice or to the wrong text.

**Why this priority**: It protects the promise "what you saw is what you approved".

**Independent Test**: Drive one open modal through each answer state with fixtures and count the intents.

**Acceptance Scenarios**:

1. **Given** an open rule, **When** the host supplies different data for it, **Then** the screen shows the new state,
   says that it changed, and offers no answer until the person confirms that they go on with the new state. No yes is
   sent by the change itself.
2. **Given** an intent was sent and no result is known yet, **When** the person looks at the modal, **Then** it says
   that the answer is on its way, no second answer can be sent, and closing it still works.
3. **Given** the host reports that a fresh proof is needed, **When** the modal shows it, **Then** it says that Studio
   asks for the password in its own window. There is no password field. If the host reports that the proof was not given,
   the same rule is shown with its actions again and a sentence says that nothing was sent to the agents.
4. **Given** the host reports that the answer was lost, **When** the modal shows it, **Then** it says that Studio does
   not know if the answer arrived, and offers only to read the item again. The other actions come back only with data
   that was read after the loss.
5. **Given** the host reports a refusal, **When** the modal shows it, **Then** a sentence says what happened and what
   the person can do. For a refusal that a newer version caused, the newer version is shown and never approved by itself.
6. **Given** the rule was already answered elsewhere, **When** the modal shows it, **Then** it says who answered, when
   and how, and offers no answer.

---

### User Story 4 - Look at approved rules, stop one, give one to public projects (Priority: P2)

**Why this priority**: The person must be able to see and take back what is in force. Approving works without it.

**Independent Test**: Open approved fixtures and use each action.

**Acceptance Scenarios**:

1. **Given** approved rules, **When** the tab "Approved" is shown, **Then** each tile shows the text, where it counts
   and since when, and a rule that applies to a public project but is not approved for public projects says "Private
   projects only".
2. **Given** an open approved rule, **When** the person reads it, **Then** it shows the same facts as a waiting rule,
   and also whether public projects get it, the version number, and who approved it and when.
3. **Given** a rule for all projects was just approved and applies to a public project, **When** the result arrives,
   **Then** a separate modal asks about public projects. It shows what they would get, who gets it, and what is left out.
4. **Given** that modal, **When** the person gives the rule to public projects, **Then** exactly one intent is sent for
   this. "Private projects only" and closing send none.
5. **Given** different public projects would get different content, **When** the modal is shown, **Then** each
   variant is shown with its projects, and links that can appear later without another yes are named.
6. **Given** an open approved rule, **When** the person chooses "Stop this rule", **Then** a confirmation shows its text
   and says that no project gets it any more. Only the confirmation sends the intent.

---

### User Story 5 - Write a rule or change one (Priority: P2)

**Why this priority**: The person can answer proposals without it, but cannot correct one.

**Independent Test**: Fill in the form for a new rule, a waiting rule and an approved rule, and check each intent.

**Acceptance Scenarios**:

1. **Given** "Add a rule", **When** the person writes a text and a reason, chooses where it counts and saves, **Then**
   one save intent holds the whole rule and says that it is new.
2. **Given** a waiting rule, **When** the person chooses "Change the text" and saves, **Then** the intent names that
   rule and the version in force the person saw, or none. The form says that the proposal goes away.
3. **Given** an approved rule, **When** the person changes and saves it, **Then** the intent names that rule and its
   version in force. The form says that the current version counts until the new one is saved.
4. **Given** a rule with a source or links, **When** it is changed, **Then** the form shows them as they are and the
   intent carries them unchanged.
5. **Given** an empty text or reason, **When** the person saves, **Then** no intent is sent, the field says what is
   missing, and it gets the focus.
6. **Given** the host reports a problem with a field, **When** the form shows it, **Then** the message is at that field,
   the field gets the focus, and everything the person wrote is still there.
7. **Given** a written text has a hidden character, **When** the person saves, **Then** the form first shows the text
   with the mark and the warning, and only a second, explicit action sends the intent.
8. **Given** the form is set to one public project, **When** the person looks at it before saving, **Then** it says that
   everyone can read the rule there.
9. **Given** a form with written text, **When** the person clicks outside, **Then** it stays open. Escape, Cancel and the
   close button close it and send nothing.

---

### User Story 6 - Answer a question about a decision record (Priority: P2)

**Why this priority**: Questions are rarer than rules and block nothing else.

**Independent Test**: Open the question fixtures and use both answers.

**Acceptance Scenarios**:

1. **Given** a question, **When** it is opened, **Then** it shows the title and number of the record, the file, why
   Kiblet asks, which decisions it is about, and the full text, and says that a yes does not make a rule.
2. **Given** an open question, **When** the person answers yes or no, **Then** exactly one intent is sent with the
   question and the state of the record that was shown.
3. **Given** a yes would give agents an earlier text than the one shown, **When** the question is opened, **Then** the
   earlier text is on the screen and a sentence says that agents get this one.
4. **Given** the record changed while it was open, **When** the host supplies the new state, **Then** User Story 3,
   scenario 1 applies.

---

### User Story 7 - Kiblet loads, fails or does not answer (Priority: P3)

**Why this priority**: Small screens, but without them a person could take "no answer" for "nothing waits".

**Independent Test**: Show each state and check that no number and no empty state is claimed.

**Acceptance Scenarios**:

1. **Given** the rules are being read, **When** the screen is shown, **Then** it says so and shows no counts and no
   empty state.
2. **Given** Kiblet does not answer, **When** the screen is shown, **Then** RUL-12 is shown with the address the host
   supplied. "Try again" and "Check the address" each send one intent. No tabs and no "Add a rule" are shown.
3. **Given** reading failed for another reason, **When** the screen is shown, **Then** it says that the rules could not
   be read and offers to try again.
4. **Given** Kiblet stops answering while a modal is open, **When** the state changes, **Then** the modal stays readable,
   says that Kiblet does not answer, and offers no answer.

---

### User Story 8 - The checks accept the new names and stay strict (Priority: P1)

A maintainer can add the new screens without weakening the check for event names, and can see honest results for the
new screens alone.

**Why this priority**: The active manifest check refuses the names that the constitution requires, so nothing can land
without this. The other checks for screens are dormant.

**Independent Test**: Run the check on the repository and on prepared wrong examples.

**Acceptance Scenarios**:

1. **Given** a new element whose events start with `studio-`, **When** the manifest check runs, **Then** it passes.
2. **Given** an existing element with a `studio-` event, a new element with an `sk-` event, any other prefix, an event
   that is not declared, or a stale manifest, **When** the check runs, **Then** it fails and names the problem.
3. **Given** the new screens, **When** their own checks run, **Then** they run without the older screens and without the
   removed library, and a failing test in them makes the command fail.
4. **Given** a phase that adds a failing test for a new screen, **When** the flow records red and green, **Then** it gets
   a usable result (neither "uncovered" nor "skipped").
5. **Given** a check that is dormant, was skipped or found no test, **When** results are reported, **Then** it is named as
   not run.

### Edge Cases

- A text of 10,000 characters, or one word of 10,000 characters: the text wraps, the modal scrolls inside, the actions
  stay reachable, nothing scrolls sideways.
- 50 kinds, 50 paths, 50 links, and a project name of 10,000 characters: all are shown in the modal, none is dropped.
- A tile shortens a long text visually and says that it is shortened. The modal never shortens.
- An unknown priority, state, refusal code or hidden-character field (Kiblet may add some): it is shown as it is or with a
  general sentence. An unknown refusal never counts as success. An item in an unknown state offers no answer.
- Emoji made of several characters get no warning. A flag made with tag characters does, as in Kiblet.
- Scripts that need joiners, such as Persian, get the warning too. The words do not accuse the author.
- Line breaks are shown as line breaks. A lone carriage return counts as a hidden character.
- The item disappears from the data while its modal is open: the modal says that it no longer waits and offers no answer.
- Two quick presses on an action send one intent.
- An action is pressed in the same moment the data changes: the intent names the version that was on the screen.
- A clash or an ending rule for which the host supplies no text: the screen says that it cannot show the rule and
  offers no yes.
- A public preview that is missing or failed: the screen says so and offers no yes for public projects.
- 200 % text zoom, reduced motion and forced colours: the content stays readable and usable.

## Requirements *(mandatory)*

### Functional Requirements

**The mosaic**

- **FR-001**: The screen MUST show three tabs, "Waiting for you", "Approved" and "Questions", each with its number.
- **FR-002**: The screens MUST give a host the number of waiting items (waiting rules plus questions) for an entry
  outside this screen, and "unknown" while that number is not known. This feature does not add the entry.
- **FR-003**: Each item MUST be one tile that opens one modal. High-priority items come first; within one priority the
  order of the data is kept. Reading order, tab order and visual order MUST be the same for every tile size.
- **FR-004**: A waiting tile MUST show the text, where it counts, when it was proposed, and tags for high priority, new or
  changes a rule, public project, and "Check the text" when any field has hidden characters.
- **FR-005**: A high-priority tile MUST be larger if the library's elements allow it. If not, the normal tile is used and
  the gap is recorded.

**What is shown before a yes**

- **FR-006**: The modal of a waiting version MUST show every field of US1 scenario 2 completely, together with the
  differences (US2-7), clashes (US2-8), ending rules (US2-9), replaced parts and public reach (US2-10) that apply.
- **FR-007**: Every text that comes from Kiblet MUST be shown literally. It MUST never be interpreted as HTML, Markdown
  or a link, also not in attributes, accessible names, tiles and messages.
- **FR-008**: A character counts as hidden if a screen normally does not show it: joiners, selectors, direction and tag
  characters, control characters (a carriage return only when no line feed follows), line and paragraph separators, blank signs, and
  an unusual space next to another space. Parts of an ordinary emoji do not count; one unusual space alone does not count.
- **FR-009**: For each field with a hidden character the modal MUST show a warning before the text that names the
  field, and a named mark at each place. This covers text, reason, source, link part, file paths, and the title, text,
  earlier text and reasons of a question. It also covers the version in force, other rules and public previews that are shown.
- **FR-010**: The warning MUST appear if Kiblet or the screen's own check finds a hidden character.
- **FR-011**: Three or more ordinary spaces or tabs in a row, also at the end of a line, MUST be made visible with their
  number. A single tab MUST be visible too. This alone gives no warning.
- **FR-012**: Marks MUST be readable by a screen reader and MUST not be part of the text in a way that makes the original
  text look different, for example when the person copies it.

**Answers**

- **FR-013**: Each action MUST send exactly one intent that crosses component boundaries, with the identifiers of what is
  on the screen. Opening an item for reading is an action too. Closing, going back, switching tabs and cancelling send none.
- **FR-014**: The approve intent MUST carry whether the person was shown that the rule is for one project and that this
  project is public. It is true only if that sentence was on the screen for the version and, if there is a version in
  force, both are for this same project.
- **FR-015**: If a yes with that statement is refused because it needs a separate yes, the screen MUST say so and offer
  the approval without it. Public projects are then asked about separately.
- **FR-016**: Rejecting and stopping MUST ask for confirmation first. The confirmation for a rejection says that it cannot
  be taken back.
- **FR-017**: After any difference in the data of the open item (its own fields, the version in force, clashes, ending
  rules, public reach or previews) the screen MUST withhold all answers until the person confirms the new state.
- **FR-018**: The screen MUST show these states of an answer: on its way, fresh proof needed, proof not given, refused,
  lost, and done. After a loss the only action is to read the item again.
- **FR-019**: There MUST be no password field and no text that asks to type a password in the screen.
- **FR-020**: Refusals MUST have an own sentence for: already answered, a newer version exists, the rule was stopped or
  replaced, a rule it replaces is no longer in force, does not cover the reach of the rule it replaces, needs a
  separate yes, the record changed, the question was answered, wait before the next try, and not signed in. All others get one general
  sentence.

**Forms**

- **FR-021**: The form MUST offer text, reason, one project or all projects, the project, priority, kinds of work and
  files. Public projects are named as public in the choice. Kinds of work are those of the chosen project; for all
  projects they are written freely.
- **FR-022**: The save intent MUST hold the complete rule, the rule it belongs to or "new", the version in force that was
  shown or none, and the statement of FR-014.
- **FR-023**: The form MUST check for empty text and reason itself. All other limits are Kiblet's; the form shows the
  problem that the host reports at the field it names, or above the form.

**Rules for all screens**

- **FR-024**: The screens MUST receive all data, also the current time, the time zone, the address and the projects,
  from the host. They MUST perform no input or output of their own.
- **FR-025**: The screens MUST use only elements of the vendored Ocelle library for controls, and project styles only for
  layout. A missing part is recorded as a component gap and the nearest existing element is used.
- **FR-026**: The words MUST be "approved", "rule", "decision record" and "question", in plain English as in the mockups.
- **FR-027**: Digits of equal width MUST NOT be applied to running text, rule texts or dates in a sentence. If a library
  element does this to text with punctuation, that is recorded as a component gap.
- **FR-028**: At 1280, 900 and 390 CSS pixels, light and dark, nothing MUST scroll sideways, and all actions MUST be
  reachable by keyboard with a visible focus and an accessible name. Results of an action MUST be announced.
- **FR-029**: Every state named in this spec MUST have a story with made-up data. There is one fixture each for: markup,
  zero-width space, control character, blank sign, unusual spaces in a row, a long row of spaces, tabs, right-to-left
  text, and very long text.

**Checks and boundaries**

- **FR-030**: The manifest check MUST accept `studio-` events only for the new screens' elements and MUST keep requiring
  `sk-` for all existing ones. Wrong prefixes, undeclared events and stale manifests MUST still fail. The change starts
  with a failing test and is proven by a plant.
- **FR-031**: The new screens MUST have their own way to be shown and tested (types, behaviour, accessibility, look) that
  does not load the older screens. The plan says which of these CI runs. What CI does not run is reported as local
  evidence only.
- **FR-032**: No file under `crates/`, `apps/desktop`, `apps/dashboard`, `packages/mission-shell` or any Cargo file MUST
  change, generated files included. If this proves impossible, work stops and the operator is asked.
- **FR-033**: Older screens, their manifest and the dormant list MUST stay unchanged in behaviour.

### Key Entities

- **Rule version**: identifier, rule, number, state, text, reason, priority, reach (all projects, or one project with name
  and public or not), kinds, paths, source, links, proposer, times, answer, approval for public projects, fields with
  hidden characters.
- **Look**: a version with what a yes would do: the version in force, the differing fields, the versions that end, and
  the other versions in full.
- **Public preview**: what a group of public projects gets, and what is left out.
- **Question**: identifier, identifier of the shown state, record number, title, file, revision, decisions, reasons,
  text, earlier text, fields with hidden characters.
- **Answer state**: what happened to the last intent for one item (FR-018), with the refusal if there is one.
- **Intent**: one action of the person with the identifiers of what was on the screen.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: With the keyboard alone a person opens a waiting rule, reads it, approves it and is back on the mosaic, in
  a test that uses no pointer.
- **SC-002**: For every action, tests show exactly one intent with exact content; for every way to close, zero.
- **SC-003**: All fixtures of FR-029 show every character of their text or a named mark for it; none adds an element or a
  link.
- **SC-004**: In all answer states of FR-018, tests show that no yes is sent for a version that was not on the screen.
- **SC-005**: The automated accessibility check finds no violation in any story, in light and dark.
- **SC-006**: At 1280, 900 and 390 pixels, in light and dark, no story is wider than its window.
- **SC-007**: The manifest check passes on the finished branch, and each of the wrong examples of US8 scenario 2 fails it.
- **SC-008**: The operator has seen pictures of the screens next to the mockups, in light, dark and at 390 pixels, before
  the last phase starts.
- **SC-009**: The list of changed files contains none of the paths of FR-032.

## Differences from the mockups

- No password step (RUL-05) and no connection form (RUL-01). The modal shows only that Studio asks for the password.
- "Earlier versions" in RUL-08 is left out; only the version number is shown.
- Full stops, commas and colons do not stand apart from the word (FR-027).
- Kinds of work are shown as Kiblet has them ("code"), because they are identifiers.
- The frame around the screen (top bar, sidebar, mockup bar) is not part of the feature.
- Shown in addition: rules that a yes ends, fields that differ, the marks of FR-011, and the answer states of FR-018.

## Assumptions

- The host reads all pages of a list before it gives the list to the screen, so the numbers are complete.
- The host makes the identifier for a saved version and repeats it after a lost answer; the screen does not make it.
- The password is asked by the desktop host in its own window (#188). These screens only show the states around it.
- The view types describe what a screen shows and live in the screens' package. #189 may change them.
- Texts of the interface are English. Dates are shown as in the mockups ("Today, 09:12", "28 December, 15:20"), with the
  year if it is not the current one.
- Search, filters, earlier versions, reports about records, projects and keys, and approving several rules at once are
  out of scope.
- A stopped rule can only be brought back by a new version, which is out of scope here because ended rules are not shown.
