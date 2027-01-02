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
from Kiblet's owner interface,
[`openapi/owner.yaml` at `72fabc3`](https://github.com/Ocelle-HQ/kiblet/blob/72fabc3542acd2b6c815e1b9bca4b6c4afd7de38/openapi/owner.yaml).
Issue #190 links an earlier commit of the same file (`e4949f5d`). The later one differs only in the description of
`hiddenCharacters`: it says which characters count and asks apps to make long rows of spaces and tabs visible.

**Words used here.** An *item* is a waiting version of a rule, an approved rule, or a question about a decision
record. A *version* is one numbered wording of a rule; its text never changes. An *intent* is the message a screen
sends to its host for one action of the person. A *yes* is any action that gives agents something new: approve, save
and approve, give to public projects, and "Yes, it is decided". An *answer* is a yes, a rejection, stopping a rule, or
"No, leave it out". The *public statement* is the sentence that a rule is for one project, that this project is public,
and that everyone can read the rule there. A yes that carries it also covers the public project (FR-014).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Read a waiting rule and answer it (Priority: P1)

A person sees which rules wait, opens one, reads exactly what they would say yes to, and approves or rejects it.

**Why this priority**: This is the purpose of the screens. Everything else supports it.

**Independent Test**: Show the mosaic with waiting fixtures. With the keyboard alone, open a tile, read it, approve
it, and check the two intents that were sent (read the item, approve) and where the focus is afterwards.

**Acceptance Scenarios**:

1. **Given** five waiting rules of which one has high priority, **When** the mosaic is shown, **Then** the tab
   "Waiting for you" shows 5, the high-priority rule is the first tile, and the reading order, the tab order and the
   order on the page are the same.
2. **Given** the mosaic, **When** the person opens a tile with the keyboard, **Then** a modal shows the exact text,
   the reason, where the rule counts and whether that project is public, priority, kinds of work, files, who proposed
   it, when, and where it comes from.
3. **Given** an open waiting rule, **When** the person approves it, **Then** exactly one approve intent is sent. It
   names the version on the screen, says which state of it was shown, and says whether it carries the public statement.
4. **Given** an approve intent was sent, **When** the host reports success, **Then** the modal closes, a short message
   says that the rule is approved, and the focus follows FR-034. If the version still needs a yes for public projects,
   US4 scenario 3 comes first. A short message stays until the person closes it or the next one replaces it.
5. **Given** an open waiting rule, **When** the person chooses Reject, **Then** a confirmation shows the text and says
   that a rejection cannot be taken back. Only the confirmation sends the reject intent. Back, Escape and the close
   button return from it to the rule, with the focus on the action that was pressed.
6. **Given** any open modal, **When** the person closes it with Escape or the close button, **Then** no intent is sent
   and the focus is on what opened it, or where FR-034 says if a result opened it or that place is gone. A click outside
   does nothing, in every modal.
7. **Given** no waiting rule, **When** the tab "Waiting for you" is shown, **Then** the empty state of RUL-11 is shown
   and its button opens the tab "Approved".
8. **Given** no approved rule, **When** the tab "Approved" is shown, **Then** it says "No approved rules yet" and "Rules
   you approve show up here."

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
   says that both would count, or that the other rule does not count now if it is not in force.
9. **Given** a yes would end versions of other rules, **When** the modal opens, **Then** each of them is shown with its
   full text under a heading that says the yes ends them. A version that waits in one of these rules is shown too, with
   its full text and a sentence that it goes away.
10. **Given** a waiting rule whose yes carries the public statement, **When** the modal opens, **Then** it shows the
    statement and what the public project does not get: the source, and each link that is left out. Links that can
    appear later without another yes are named as such.
11. **Given** a right-to-left text next to left-to-right facts, **When** the modal opens, **Then** the text has its own
    direction and does not reorder anything around it.
12. **Given** a waiting rule that applies to a public project and whose yes does not carry the public statement,
    **When** the modal opens, **Then** it says that public projects do not get the rule with this yes and that Studio
    asks about them next. For one public project it says that no project gets the rule until then. If public projects
    get the current version, or a rule that the yes ends, it also says that they lose it with this yes (FR-040).
13. **Given** a version that replaces only a part of another rule, **When** the modal opens, **Then** it shows the named
    part and that rule's text, and says that the other rule stays.
14. **Given** a tile was opened, **When** its details are still being read, **Then** the modal shows what the tile's
    data holds, says that the rest is being read, and offers no answer and no change. The first arrival of the details
    is not a change (FR-017).
15. **Given** the details could not be read, **When** the modal shows it, **Then** it says so and offers to read them
    again, but no answer and no change. Scenarios 14 and 15 also apply to approved rules and questions.

---

### User Story 3 - The answer does not go as planned (Priority: P1)

The rule changes while it is open, the answer is lost, Kiblet refuses it, or a fresh proof is needed. The person always
knows what happened and never says yes twice or to the wrong text.

**Why this priority**: It protects the promise "what you saw is what you approved".

**Independent Test**: Drive one open modal through each answer state with fixtures and count the intents.

**Acceptance Scenarios**:

1. **Given** an open rule, **When** the host supplies different data for it (FR-017), **Then** the screen shows the new
   state, says that it changed, and offers no answer until the person confirms that they go on with the new state. No
   yes is sent by the change itself.
2. **Given** an intent was sent and no result is known yet, **When** the person looks at the modal, **Then** it says
   that the answer is on its way, no second answer can be sent for this item, and closing it still works. New data does
   not change this state, also while a fresh proof is needed; it is shown when the result has arrived, and scenario 1
   then applies.
3. **Given** the host reports that a fresh proof is needed, **When** the modal shows it, **Then** it says that Studio
   asks for the password in its own window. There is no password field. When the proof was given, the host goes on with
   the same answer: the modal says again that it is on its way, and the screen sends no second intent. If the host
   reports that the proof was not given, the same rule is shown with its actions again and a sentence says that nothing
   was sent to the agents.
4. **Given** the host reports that the answer was lost, **When** the modal shows it, **Then** it says that Studio does
   not know if the answer arrived, and offers only to read the item again. The other actions come back only with data
   that was read after the loss. If this data shows that the answer was stored, it counts as done. If a question is
   gone, the modal says that it no longer waits and that Studio cannot tell how it was answered.
5. **Given** the host reports a refusal, **When** the modal shows it, **Then** a sentence says what happened and what
   the person can do. For a refusal that a newer version caused, the newer version is shown and never approved by
   itself.
6. **Given** the rule was already answered elsewhere, **When** the modal shows it, **Then** it says who answered, when
   and how, and offers no answer.
7. **Given** the modal was closed while the answer was on its way, **When** the host reports success, **Then** a short
   message says what was done and is announced. No modal opens. If public projects still need a yes, the message says so
   and that it can be given in the tab "Approved".
8. **Given** the same, **When** the host reports a refusal, a loss, an ended sign-in or that the proof was not given,
   **Then** a message above the tabs names the item, says what happened, is announced, and stays until the person opens
   the item from it or newer data settles it. While no tabs are shown, it waits until they are back. The tile, if there
   still is one, has the tag "Not answered". Opened, the item shows this state.
9. **Given** the same, **When** the host reports that a fresh proof is needed, **Then** a message says that Studio asks
   for the password in its own window, until the next result arrives.
10. **Given** a result arrives after closing, **When** the message appears, **Then** the focus moves only if it was on a
    tile that is now gone; then it follows FR-034. If another modal is open, it stays as it is, and the message is shown
    and announced when that modal closes.

---

### User Story 4 - Look at approved rules, stop one, give one to public projects (Priority: P2)

**Why this priority**: The person must be able to see and take back what is in force. Approving works without it.

**Independent Test**: Open approved fixtures and use each action.

**Acceptance Scenarios**:

1. **Given** approved rules, **When** the tab "Approved" is shown, **Then** each tile shows the text, where it counts
   and since when. A rule for all projects that applies to a public project but is not approved for public projects says
   "Private projects only". A rule for one public project without that approval says "No project gets it yet".
2. **Given** an open approved rule, **When** the person reads it, **Then** it shows the same facts as a waiting rule,
   and also whether public projects get it, the version number, and who approved it and when. For one public project
   without the approval for public projects it says that the project does not get the rule yet, because it is public.
3. **Given** a version was just approved or saved, applies to a public project and has no approval for public projects,
   **When** the result arrives in the open modal, **Then** a separate modal takes its place, gets the focus and asks
   about public projects. It shows what they would get, who gets it, and what is left out. While this preview is being
   read or if it could not be read, the modal says so and offers no yes; after a failure it offers to read it again.
4. **Given** that modal, **When** the person gives the rule to public projects, **Then** exactly one intent is sent for
   this. It says which state was shown. "Private projects only" and closing send none. For one public project the button
   is "Not now" and a sentence says that no project gets the rule yet. If public projects lost a version with the
   approval or save just before, a sentence at this button says that they stay without it (FR-040). Afterwards the focus
   follows FR-034.
5. **Given** different public projects would get different content, **When** the modal is shown, **Then** each variant
   is shown with its projects, and links that can appear later without another yes are named. A private project is
   listed apart, as one that would get this if it became public. A variant without a project is for "public projects you
   make later".
6. **Given** an open approved rule, **When** the person chooses "Stop this rule", **Then** a confirmation shows its text
   and says that no project gets it any more. If a version of this rule waits, the confirmation shows its text and says
   that it goes away too. Only the confirmation sends the intent. Going back works as in US1 scenario 5.
7. **Given** an open approved rule that applies to a public project and has no approval for public projects, **When**
   the person chooses "Give it to public projects", **Then** the modal of scenario 3 opens, and scenarios 4 and 5 apply.

---

### User Story 5 - Write a rule or change one (Priority: P2)

**Why this priority**: The person can answer proposals without it, but cannot correct one.

**Independent Test**: Fill in the form for a new rule, a waiting rule and an approved rule, and check each intent.

**Acceptance Scenarios**:

1. **Given** "Add a rule", **When** the person writes a text and a reason, chooses where it counts and saves, **Then**
   one save intent holds the whole rule and says that it is new.
2. **Given** a waiting rule, **When** the person chooses "Change the text" and saves, **Then** the intent names that
   rule and the version in force the person saw, or none. The form says that the proposal goes away. If saving also ends
   other rules, they and what waits in them are shown as in US2 scenario 9.
3. **Given** an approved rule, **When** the person changes and saves it, **Then** the intent names that rule and its
   version in force. The form says that the current version counts until the new one is saved. If a version of this
   rule waits, the form shows its text and says that it goes away.
4. **Given** a rule with a source or links, **When** it is changed, **Then** the form shows them as they are and the
   intent carries them unchanged.
5. **Given** an empty text or reason, **When** the person saves, **Then** no intent is sent, the field says what is
   missing, and it gets the focus.
6. **Given** the host reports a problem with a field, **When** the form shows it, **Then** the message is at that field,
   the field gets the focus, and everything the person wrote is still there.
7. **Given** the text, reason, kinds or files, or a source or link that is kept, has a hidden character, **When** the
   person saves, **Then** the form first shows each of these fields with the mark and the warning, and only a second,
   explicit action sends the intent. An edit after the warning starts this check again.
8. **Given** the form is set to one public project, **When** saving would carry the public statement (FR-014), **Then**
   the form shows the statement and says that the source, if there is one, is left out. In every other case that applies
   to a public project it says that Studio asks about public projects after saving, and US4 scenario 3 follows. What
   public projects lose by saving is said before it (FR-040).
9. **Given** a form with written text, **When** the person uses Escape, Cancel or the close button, **Then** it closes
   and sends nothing.
10. **Given** an open form, **When** the data changes for the version in force, the waiting version, what saving ends or
    whether the project is public, **Then** the form says so, shows the new state and offers no saving until the person
    confirms it. The next save names the version in force and the state that are then shown.
11. **Given** a save was sent, **When** it is on its way or a fresh proof is needed, **Then** the form says so as in US3
    scenarios 2 and 3, and its fields cannot be changed.
12. **Given** the save was refused or the proof was not given, **When** the form shows it, **Then** it says what
    happened and can be changed and saved again. If the version in force is not the one that was shown, scenario 10
    applies. FR-020 says when saving again cannot help.
13. **Given** the save was lost, **When** the form shows it, **Then** it says that Studio does not know if the rule was
    saved and offers only "Check if it was saved". If it was saved, it counts as done. If not, the person can save
    again. If it could not be checked, nothing changes. So a new rule is not made twice.
14. **Given** any case of scenarios 10 to 13, **When** the form shows it, **Then** everything the person wrote is still
    there. This also holds if the form was closed after saving: it is opened again from the message (US3 scenario 8).

---

### User Story 6 - Answer a question about a decision record (Priority: P2)

**Why this priority**: Questions are rarer than rules and block nothing else.

**Independent Test**: Open the question fixtures and use both answers.

**Acceptance Scenarios**:

1. **Given** a question, **When** it is opened, **Then** it shows the title and number of the record, the file, why
   Kiblet asks, which decisions it is about, and the full text, and says that a yes does not make a rule and that
   an answer cannot be changed here afterwards.
2. **Given** an open question, **When** the person answers yes or no, **Then** exactly one intent is sent with the
   question and the state of the record that was shown.
3. **Given** a yes would give agents an earlier text than the one shown, **When** the question is opened, **Then** the
   earlier text is on the screen and a sentence says that agents get this one.
4. **Given** the record changed while it was open, **When** the host supplies the new state, **Then** User Story 3,
   scenario 1 applies.
5. **Given** questions, **When** the tab "Questions" is shown, **Then** each tile shows the number and title of the
   record, its file and the tag "Not clear". Without questions it says "No questions" and "Kiblet asks here when it
   cannot tell if a decision record counts."

---

### User Story 7 - Kiblet loads, fails, does not answer or needs a new sign-in (Priority: P3)

**Why this priority**: Small screens, but without them a person could take "no answer" for "nothing waits".

**Independent Test**: Show each state and check that no number and no empty state is claimed.

**Acceptance Scenarios**:

1. **Given** the rules are being read for the first time, **When** the screen is shown, **Then** it says so and shows no
   counts and no empty state.
2. **Given** Kiblet does not answer, **When** the screen is shown, **Then** RUL-12 is shown with the address the host
   supplied. "Try again" and "Check the address" each send one intent. No tabs and no "Add a rule" are shown.
3. **Given** reading failed for another reason, **When** the screen is shown, **Then** it says that the rules could not
   be read and offers to try again.
4. **Given** Kiblet stops answering while a modal is open, **When** the state changes, **Then** the modal stays
   readable, says that Kiblet does not answer, and offers no answer. What was written in a form stays. If an answer is
   on its way, US3 scenario 2 applies until its result arrives.
5. **Given** the sign-in to Kiblet has ended, **When** the screen is shown, **Then** it says "Your sign-in to Kiblet has
   ended" and offers "Sign in again". The button sends one intent, and the desktop app opens its own window. There is no
   password field, and no tabs, counts, empty state or "Add a rule" are shown.
6. **Given** the sign-in ends while a modal is open, also as the result of an answer, **When** the state changes,
   **Then** the modal stays readable, shows the same message and button, and offers no answer. After an answer it says
   that nothing was stored. What was written in a form stays.
7. **Given** rules are already shown, **When** they are read again, **Then** they stay with their numbers. If this
   reading fails, a message says that they may be out of date and offers to try again.
8. **Given** only one list could not be read, **When** the screen is shown, **Then** its tab has no number and says that
   it could not be read, with "Try again". The other tabs work.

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
4. **Given** a phase that adds a failing test for a new screen, **When** the flow records red and green, **Then** it
   gets a usable result (neither "uncovered" nor "skipped").
5. **Given** a check that is dormant, was skipped or found no test, **When** results are reported, **Then** it is named
   as not run.

### Edge Cases

- A text of 10,000 characters, or one word of 10,000 characters: the text wraps, the modal scrolls inside, the actions
  stay reachable, nothing scrolls sideways.
- 50 kinds, 50 paths, 50 links, and a project name of 10,000 characters: all are shown in the modal, none is dropped.
- A tile shortens a long text visually and says that it is shortened. The modal never shortens.
- An unknown priority, state or hidden-character field (Kiblet may add some) is shown as it is. An unknown refusal gets
  the general sentence and never counts as success. An item in an unknown state offers no answer.
- Emoji made of several characters get no warning. A flag made with tag characters does, as in Kiblet.
- Scripts that need joiners, such as Persian, get the warning too. The words do not accuse the author.
- Line breaks are shown as line breaks. A lone carriage return counts as a hidden character.
- The item disappears from the data while its modal is open: the modal says that it no longer waits and offers no
  answer. While an answer is on its way, US3 scenario 2 applies instead.
- Two quick presses on an action send one intent.
- An action is pressed in the same moment the data changes: the intent names the version that was on the screen.
- A clash, a replaced part, an ending rule or a version that goes away for which the host supplies no text: the screen
  says that it cannot show it and offers no action that touches it, except rejecting.
- A public preview that is missing or failed: the screen says so, offers to read it again, and offers no yes that covers
  public projects. This includes approving a waiting rule with the public statement. Rejecting stays possible.
- "Add a rule" or "Change" while an earlier save has no known result: that form opens again. No other save is offered.
- 320 × 256 CSS pixels (400 % zoom in a window of 1280 × 1024): the mosaic, the longest modal and the form do not
  scroll sideways, and every action can be reached with Tab and is scrolled into view when it has the focus.
- 200 % text zoom: all text and actions stay visible and reachable, and nothing overlaps or is cut off. Reduced motion:
  nothing moves. Forced colours: focus, selected tab, warnings and marks can still be told apart.

## Requirements *(mandatory)*

### Functional Requirements

**The mosaic**

- **FR-001**: The screen MUST show three tabs, "Waiting for you", "Approved" and "Questions", each with its number.
- **FR-002**: The screens MUST give a host the number of waiting items (waiting rules plus questions) for an entry
  outside this screen, and "unknown" while one of the two lists is not known. It is a value that follows from the same
  data, not an intent. This feature does not add the entry.
- **FR-003**: Each item MUST be one tile that opens one modal. High-priority items come first; within one priority the
  order of the data is kept. Reading order, tab order and visual order MUST be the same for every tile size.
- **FR-004**: A waiting tile MUST show the text, where it counts, when it was proposed, and tags for high priority,
  "New" (its rule has no version in force) or "Changes a rule" (it has one), public project, and "Check the text" when
  any field has hidden characters. The host says if there is a version in force; if that is not known, neither "New" nor
  "Changes a rule" is shown.
- **FR-005**: A high-priority tile MUST be two columns wide where there is more than one column. What the library's tile
  cannot do is recorded as a gap (see "Differences from the mockups").
- **FR-034**: When a modal closes after a result, the focus MUST go to the tile of the same rule or question if it is
  still in the tab. Otherwise it goes to the tile that took its place, to the last tile if there is none after it, or to
  the selected tab if no tile is left. After saving a new rule it goes to "Add a rule". No result changes the tab.
- **FR-035**: Approved tiles and modals MUST follow US4 scenarios 1 and 2, and question tiles and modals US6 scenarios
  1, 3 and 5.

**What is shown before a yes**

- **FR-006**: The modal of a waiting version MUST show every field of US1 scenario 2 completely, together with the
  differences (US2-7), clashes (US2-8), ending rules and versions that go away (US2-9), public reach (US2-10, US2-12)
  and replaced parts (US2-13) that apply. No answer MUST be offered before the details have arrived (US2-14, US2-15).
- **FR-036**: Before stopping a rule and before saving, the screen MUST show every version that ends or goes away, with
  its full text (US4-6, US5-2, US5-3).
- **FR-040**: If public projects get the version in force, or a rule that a yes or a save ends, and this yes or save
  does not cover them, the screen MUST say before it that they lose it. If the new version applies to a public project,
  it also says that they get the new one only after a separate yes. The public-projects modal that follows repeats what
  they lost (US4-4).
- **FR-007**: Every text that comes from Kiblet MUST be shown literally. It MUST never be interpreted as HTML, Markdown
  or a link, also not in attributes, accessible names, tiles and messages.
- **FR-008**: A character counts as hidden if a screen normally does not show it: joiners, selectors, direction and tag
  characters, control characters (a carriage return only when no line feed follows), line and paragraph separators,
  blank signs, and an unusual space next to another space. Parts of an ordinary emoji do not count; one unusual space
  alone does not count.
- **FR-009**: For each field with a hidden character the modal MUST show a warning before the text that names the
  field, and a named mark at each place. This covers text, reason, source, link part, file paths, and the title, text,
  earlier text and reasons of a question. It also covers the version in force, other rules and public previews that are
  shown, and every name from Kiblet: projects, proposers, who answered, kinds of work, and the file of a record.
- **FR-010**: The warning MUST appear if Kiblet or the screen's own check finds a hidden character.
- **FR-011**: Three or more ordinary spaces or tabs in a row, also at the end of a line, MUST be made visible with their
  number. A single tab MUST be visible too. One or two spaces are not marked, also not at the end of a line. This alone
  gives no warning.
- **FR-012**: Marks MUST be readable by a screen reader. Text that the person copies MUST equal the original, character
  for character, without the marks.

**Answers**

- **FR-013**: Each action in this table MUST send exactly one intent that crosses component boundaries, with these facts
  as they were on the screen:

  | Action | Facts in the intent |
  |---|---|
  | Open a tile, open an item from a message, or read an item again | waiting rule, approved rule or question; its identifier |
  | Approve | version; the state that was shown; public statement yes or no |
  | Confirm a rejection | version |
  | Confirm stopping a rule | version |
  | "Give it to public projects" in an approved rule, or read the preview again | version (asks for the preview, is no yes) |
  | "Give it to public projects" in the public-projects modal | version; the state that was shown |
  | "Yes, it is decided" or "No, leave it out" | question; state of the record; yes or no |
  | Save and approve | see FR-022 |
  | "Check if it was saved" | the rule or "new" |
  | "Try again", "Check the address", "Sign in again" | none; each is its own intent |

  Everything else stays in the screen and sends none: tabs, "See approved rules", "Add a rule", "Change", the first
  press on Reject or "Stop this rule", going on with a changed state, the first save of a text with a hidden character,
  a save that the form itself refuses, opening a form again, Back, Cancel, "Private projects only", "Not now" and
  closing. The public-projects modal that follows a result sends none when it opens; the host supplies its preview. *The
  state that was shown* names the details and the public preview that were on the screen, as the host numbered them.
- **FR-014**: The approve intent MUST carry whether the yes includes the public statement. It does only if the rule is
  for one project that is public, the version in force, if there is one, is for this same project, and the statement and
  the preview of US2-10 were on the screen. When saving, there is no preview yet: the save carries the statement only if
  the first two conditions hold, the statement was on the screen and the rule has no links.
- **FR-015**: If a yes with that statement is refused because it needs a separate yes, the screen MUST say so and offer
  to approve or save without it, together with what public projects lose by that (FR-040). Public projects are then
  asked about separately.
- **FR-037**: After every approval or save, the screen MUST ask about public projects if the version applies to one and
  has no approval for them (US4-3), or name it in the message if the modal was closed (US3-7). An approved rule in this
  state MUST offer the same question (US4-7). The question MUST show the preview as US4-3 and US4-5 say.
- **FR-016**: Rejecting and stopping MUST ask for confirmation first. The confirmation for a rejection says that it
  cannot be taken back.
- **FR-017**: After any difference in the data of the open item (its own fields, the version in force, clashes, replaced
  parts, ending rules, versions that go away, public reach or previews) the screen MUST withhold all answers until the
  person confirms the new state. Another order of kinds of work or files is not a difference.
- **FR-018**: The screen MUST show these states of an answer: on its way, fresh proof needed, proof not given, refused,
  lost, and done. After a loss the only action is to read the item again, or for a form to check if it was saved. This
  holds for every answer, forms included. A result that arrives after closing MUST be shown and announced (US3-7 to
  US3-10).
- **FR-019**: There MUST be no password field and no text that asks to type a password in the screen.
- **FR-020**: Refusals MUST have an own sentence for: already answered, a newer version exists, the rule was stopped or
  replaced, a rule it replaces is no longer in force, does not cover the reach of the rule it replaces, needs a separate
  yes, the record changed, the question was answered, and wait before the next try. All others get one general sentence.
  Problems with what a form holds are not meant here (FR-023). A sign-in that has ended is not a refusal sentence but
  the state of US7-5 and US7-6. After a refusal these actions remain:

  | Refusal | What the person can still do |
  |---|---|
  | already answered, question answered | nothing here; the item is answered |
  | a newer version exists, the record changed | go on with the new state (US3-1) |
  | the rule was stopped or replaced | write it as a new rule |
  | a rule it replaces is no longer in force | reject it and write it as a new rule; not approve or change it, because the link stays |
  | does not cover the reach of the rule it replaces | reject it, or change where it counts |
  | needs a separate yes | see FR-015 |
  | wait before the next try, all others | the same actions as before |

**Forms**

- **FR-021**: The form MUST offer text, reason, one project or all projects, the project, priority, kinds of work and
  files. Public projects are named as public in the choice. Kinds of work are those of the chosen project; for all
  projects they are written freely. Chosen kinds that the project does not have, also after another project is chosen,
  stay in the form and are named as not fitting until the person removes them.
- **FR-022**: The save intent MUST hold the complete rule, the rule it belongs to or "new", the version in force that
  was shown or none, the state that was shown (FR-013), and whether it carries the public statement (FR-014).
- **FR-023**: The form MUST check for empty text and reason itself. All other limits are Kiblet's; the form shows the
  problem that the host reports at the field it names, or above the form. The host names the problem, the screen has the
  words: empty, too long, too many, a character or a path that is not allowed, kinds that the project does not have, too
  long in total, and nothing changed. Any other problem gets one general sentence.
- **FR-038**: The form MUST keep what was written until the save is done or the person closes the form while no result
  is awaited (US5-10 to US5-14).

**Rules for all screens**

- **FR-024**: The screens MUST receive all data, also the current time, the time zone, the address and the projects,
  from the host. They MUST perform no input or output of their own.
- **FR-025**: The screens MUST use only elements of the vendored Ocelle library for controls, and project styles only
  for layout. A missing part is recorded as a component gap and the nearest existing element is used.
- **FR-026**: The words MUST be "approved", "rule", "decision record" and "question", with the wording of the mockups
  where they have it. Studio's own texts MUST NOT use "ADR", "in force", "withdraw", "outdated", "contradicts" or a
  refusal code.
- **FR-027**: Digits of equal width MUST NOT be applied to running text, rule texts or dates in a sentence. If a library
  element does this to text with punctuation, that is recorded as a component gap.
- **FR-028**: At 1280, 900 and 390 CSS pixels, light and dark, nothing MUST scroll sideways, and all actions MUST be
  reachable by keyboard with a visible focus and an accessible name. Results of an action MUST be announced. At
  320 × 256 CSS pixels the same holds for the mosaic, the longest modal and the form.
- **FR-039**: The states of the whole screen MUST follow US7: first reading, reading again, one list failed, all failed,
  Kiblet offline, and sign-in ended.
- **FR-029**: Every state named in this spec MUST have a story with made-up data. There is one fixture each for: markup,
  zero-width space, control character, blank sign, unusual spaces in a row, a long row of spaces, tabs, right-to-left
  text, very long text, and a yes that takes a rule away from public projects.

**Checks and boundaries**

- **FR-030**: The manifest check MUST accept `studio-` events only for the new screens' elements and MUST keep requiring
  `sk-` for all existing ones. Wrong prefixes, undeclared events and stale manifests MUST still fail. The change starts
  with a failing test and is proven by a plant.
- **FR-031**: The new screens MUST have their own way to be shown and tested (types, behaviour, accessibility, look)
  that does not load the older screens. The plan says which of these CI runs. What CI does not run is reported as local
  evidence only.
- **FR-032**: No file under `crates/`, `apps/desktop`, `apps/dashboard`, `packages/mission-shell` or any Cargo file MUST
  change, generated files included. If this proves impossible, work stops and the operator is asked.
- **FR-033**: Older screens, their manifest and the dormant list MUST stay unchanged in behaviour.

### Key Entities

- **Rule version**: identifier, rule, number, state, text, reason, priority, reach (all projects, or one project with
  name and public or not), kinds, paths, source, links, proposer, times, answer, approval for public projects, fields
  with hidden characters.
- **Look**: a version with what a yes would do: the version in force, the differing fields, the versions that end or go
  away, and the other versions in full.
- **Public preview**: what a group of public projects gets, and what is left out.
- **Question**: identifier, identifier of the shown state, record number, title, file, revision, decisions, reasons,
  text, earlier text, fields with hidden characters.
- **Answer state**: what happened to the last intent for one item (FR-018), with the refusal if there is one.
- **Intent**: one action of the person with the identifiers of what was on the screen, and for a yes to a rule the state
  that was shown.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: With the keyboard alone a person opens a waiting rule, reads it, approves it and is back on the mosaic, in
  a test that uses no pointer.
- **SC-002**: For every action in the table of FR-013, tests show exactly one intent with exact content; for everything
  that stays in the screen, zero.
- **SC-003**: All fixtures of FR-029 show every character of their text or a named mark for it; none adds an element or
  a link.
- **SC-004**: In all answer states of FR-018, tests show that no yes is sent for a version that was not on the screen.
- **SC-005**: The automated accessibility check finds no violation in any story, in light and dark.
- **SC-006**: At 1280, 900 and 390 pixels, in light and dark, no story is wider than its window. At 320 × 256 pixels the
  same holds for the mosaic, the longest modal and the form, and every action in them can be reached with Tab.
- **SC-007**: The manifest check passes on the finished branch, and each of the wrong examples of US8 scenario 2 fails
  it.
- **SC-008**: The operator has seen pictures of the screens next to the mockups, in light, dark and at 390 pixels,
  before the last phase starts.
- **SC-009**: The list of changed files contains none of the paths of FR-032.

## Differences from the mockups

**Left out**

- No password step (RUL-05) and no connection form (RUL-01). The modal shows only that Studio asks for the password.
- "Earlier versions" in RUL-08 is left out; only the version number is shown.
- The frame around the screen (top bar, sidebar, mockup bar) is not part of the feature.

**Shown in addition**

- Rules that a yes ends, versions that go away, replaced parts, fields that differ, the marks of FR-011, the answer
  states of FR-018, messages for results that arrive after closing, what public projects lose by a yes, and reading
  and failed states.
- "Your sign-in to Kiblet has ended" with "Sign in again" (operator, 2026-12-30). It is not in the mockups.
- An empty state for "Approved", and the tag "Not answered".

**Other words or behaviour**

- A click outside does not close a modal. In the prototype it does.
- Stopping says "No project gets it any more. If you want it back, write it again." The prototype says that the rule can
  still be seen later, but stopped rules are not shown here.
- For one public project "Private projects only" would be wrong. It says "No project gets it yet" and "Not now" instead.
- A question says that the answer cannot be changed here afterwards.
- Full stops, commas and colons do not stand apart from the word (FR-027), except in the gap below.
- Kinds of work are shown as Kiblet has them ("code"), because they are identifiers.
- In the form, the kinds of the chosen project are tags to switch on and off. The prototype has a text field for them.

**Component gaps** (what the library cannot do today; each is recorded and the nearest existing element is used)

- The high-priority tile is two columns wide, but has no gold ground and no larger text.
- Tags are below the text of a tile, not above it, and the text has regular weight.
- A modal has no place for a line under its title. Project, proposer and tags are at the top of the content.
- There is no check mark, layers or refresh icon. The nearest icon or none is used; the words carry the meaning.
- There is no element for choosing several things at once. The form uses tags that can be switched on and off.
- The list of facts gives digits equal width, so a value such as "Today, 09:12" shows the spacing flaw of FR-027.

## Assumptions

- The host reads all pages of a list before it gives the list to the screen, so the numbers are complete.
- The host makes the identifier for a saved version and repeats it after a lost answer; the screen does not make it.
  With it the host can check if a lost save was stored.
- The host reads the details of an item after it was opened. They include a version of the same rule that waits, the
  other versions a yes touches, and, for a rule for one public project, the preview.
- The password is asked by the desktop host in its own window (#188). These screens only show the states around it. If
  the details of the item change before the proof is given, the host does not go on with the answer: it reports that the
  proof was not given and supplies the new state. The same holds if the host already has a different state than the one
  a yes names as shown, also when no fresh proof is needed.
- The view types describe what a screen shows and live in the screens' package. #189 may change them.
- Texts of the interface are English. Dates are shown as in the mockups ("Today, 09:12", "28 December, 15:20"), with the
  year if it is not the current one.
- Search, filters, earlier versions, reports about records, projects and keys, and approving several rules at once are
  out of scope.
- A stopped rule can only be brought back by a new version, which is out of scope here because ended rules are not
  shown. The person can write the same text as a new rule.
