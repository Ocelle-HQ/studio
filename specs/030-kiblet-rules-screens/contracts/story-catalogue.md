# Contract: the story catalogue

One row for each story of the Rules screens. A story shows one state that the spec names (FR-029). The test
`packages/studio-rules/test/browser/every-story.test.mjs` holds the same ids, the visible words and the number of rows,
and fails if they and the exported stories differ in either direction (plan D7). "Row" means a row of "Which answers a
modal offers" in data-model.md. The words describe what must be visible after the steps of the story; words in quotation
marks are exact, the exact form of the others is in `src/defaults/words.ts`.

| Phase | New stories | Expected number after the phase |
|---|---|---|
| 2 | 1 | 1 |
| 3 | 41 | 42 |
| 4 | 39 | 81 |
| 5 | 38 | 119 |

Phase 1 has no package and phase 6 adds no story. At the end of phase 5 the same test checks that nothing is missing.
It holds a fixed list of spec.md: the acceptance scenarios, each of their states one by one, the FR-029 fixtures, the
refusals of FR-020, the states of FR-021 and the Edge Cases. Each entry has the ids of the rows that show it, or the
reason why it has no row: an action, a check (US8), or a condition with the test file that covers it. A state that
turns out to be missing gets a row here and a story in phase 5, but the implementer first stops and tells the
orchestrator.

## Phase 2

| Id | State | Visible |
|---|---|---|
| `screen-reading` | US7-1 | the rules are being read |

## Phase 3

| Id | State | Visible |
|---|---|---|
| `screen-offline` | US7-2, RUL-12 | Kiblet does not answer, the address |
| `screen-failed` | US7-3 | the rules could not be read |
| `screen-signed-out` | US7-5 | "Your sign-in to Kiblet has ended" |
| `mosaic-waiting` | US1-1, RUL-02 | "Waiting for you" with 5, five tiles |
| `mosaic-nothing-waits` | US1-7, RUL-11 | the empty state |
| `mosaic-out-of-date` | US7-7 | the rules may be out of date |
| `mosaic-one-list-unread` | US7-8 | this list could not be read |
| `message-approved` | US1-4 | the rule is approved |
| `waiting-new` | US1-2, RUL-03 | row 15, "Approve" |
| `waiting-change` | US2-7, RUL-04 | the text now and after the yes |
| `waiting-clash` | US2-8, RUL-04 | both would count |
| `waiting-clash-not-counting` | US2-8 | the other rule does not count now |
| `waiting-ends-others` | US2-9 | the yes ends these rules; one also has a waiting version |
| `waiting-replaces-part` | US2-13 | the other rule stays |
| `waiting-public-statement` | US2-10 | everyone can read the rule there; what is left out |
| `waiting-public-later` | US2-12 | for one public project: Studio asks about it next, no project gets the rule until then |
| `waiting-confirm-reject` | US1-5 | a rejection cannot be taken back |
| `waiting-on-its-way` | row 1 | the answer is on its way |
| `waiting-signed-out` | row 2 | "Your sign-in to Kiblet has ended", in the modal |
| `waiting-offline` | row 3 | Kiblet does not answer, in the modal |
| `waiting-gone` | row 8 | it no longer waits |
| `waiting-details-reading` | row 9 | the rest is being read |
| `waiting-details-unread` | row 10 | the details could not be read |
| `waiting-changed` | row 11 | "Go on with the new state" |
| `waiting-unknown-state` | row 12 | the state as it is |
| `waiting-text-missing` | row 13 | a text cannot be shown |
| `waiting-preview-missing` | row 14 | what the project gets is not here yet, no word about a failure, "Read it again" |
| `fixture-markup` | FR-029 | `<b>x</b>` as text |
| `fixture-zero-width-space` | FR-029 | the mark "zero-width space" |
| `fixture-control-character` | FR-029, US2-5 | its mark, also in the reason, the source, a file and a link part; the warning names these fields |
| `fixture-blank-sign` | FR-029 | its mark |
| `fixture-unusual-spaces` | FR-029 | their marks |
| `fixture-long-row-of-spaces` | FR-029 | the mark with the number, no warning |
| `fixture-tabs` | FR-029 | the mark with the number, no warning |
| `fixture-right-to-left` | FR-029 | the text, from right to left |
| `fixture-very-long-text` | FR-029 | the last word of the text |
| `fixture-takes-away` | FR-029, FR-040 | public projects lose the rule with this yes |
| `fixture-right-to-left-hidden-first` | D5 | the mark first, the text from right to left |
| `fixture-direction-override` | D5 | the mark "right-to-left override" at its place |
| `fixture-stray-isolate-end` | D5 | the mark at its place, the neighbour unchanged |
| `fixture-kiblet-names-field` | US2-6 | Studio could not mark the place |

## Phase 4

| Id | State | Visible |
|---|---|---|
| `waiting-proof` | row 1, US3-3 | Studio asks for the password in its own window |
| `waiting-lost` | row 4 | Studio does not know if the answer arrived |
| `waiting-no-proof` | US3-3 | nothing was sent to the agents |
| `waiting-signed-in-again` | US3-8, US7-6 | nothing was stored, "Approve" |
| `refused-newer-version-waiting` | row 5 | a newer version exists, "Read it again" |
| `refused-newer-version` | row 11, US3-5 | the newer version, "Go on with the new state" |
| `refused-rule-ended` | row 6 | "Write it as a new rule" |
| `refused-answered` | row 7, US3-6 | who answered, when and how |
| `refused-replaced-not-in-force` | FR-020 | the sentence, no "Approve" |
| `refused-reach` | FR-020 | the sentence, no "Approve" |
| `refused-separate-yes` | FR-015 | "Approve without the public project" |
| `refused-wait` | FR-020 | wait before the next try, "Approve" |
| `refused-something-else` | FR-020 | the general sentence, "Approve" |
| `message-refused` | US3-8 | the message above the tabs, the tag "Not answered" |
| `message-lost` | US3-8 | the message above the tabs |
| `message-no-proof` | US3-8 | the message above the tabs |
| `message-signed-out` | US3-8 | the message after the new sign-in |
| `message-proof` | US3-9 | Studio asks for the password in its own window |
| `message-public-open` | US3-7 | it can be given in the tab "Approved" |
| `mosaic-approved` | US4-1, RUL-07 | "Approved" with its number, "Private projects only", "No project gets it yet" |
| `mosaic-no-approved` | US1-8 | "No approved rules yet" |
| `approved-rule` | US4-2, RUL-08 | row 15, "Stop this rule" |
| `approved-characters` | FR-009 | the warning names the field, the mark at its place |
| `approved-details-reading` | row 9, US2-15 | the rest is being read |
| `approved-details-unread` | row 10, US2-15 | the details could not be read, "Read it again" |
| `approved-private-only` | US4-7 | "Give it to public projects" |
| `approved-one-public-project` | US4-2 | the project does not get the rule yet |
| `approved-confirm-stop` | US4-6 | no project gets it any more |
| `approved-confirm-stop-waiting` | US4-6 | the waiting version goes away too |
| `public-ask` | US4-3, RUL-06 | what public projects would get |
| `public-variants` | US4-5 | each variant with its projects |
| `public-one-project` | US4-4 | "Not now" |
| `public-taken-away` | US4-4 | they stay without it |
| `public-reading` | US4-3 | the preview is being read |
| `public-unread` | US4-3 | the preview could not be read, "Read it again" |
| `public-changed` | row 11, FR-017 | a private project became public, the preview is the same, "Go on with the new state" |
| `public-characters` | FR-009 | the warning names the field of the preview, the mark at its place |
| `public-given` | row 10a | public projects get it already, who approved it for them and when, no yes |
| `public-project-unknown` | row 11a | Studio does not know this project any more, no yes |

## Phase 5

| Id | State | Visible |
|---|---|---|
| `mosaic-questions` | US6-5 | "Questions" with its number, "Not clear" |
| `mosaic-no-questions` | US6-5 | "No questions" |
| `question` | US6-1, RUL-10 | a yes does not make a rule |
| `question-details-reading` | row 9, US2-15 | the rest is being read |
| `question-details-unread` | row 10, US2-15 | the details could not be read, "Read it again" |
| `question-earlier-text` | US6-3 | agents get the earlier text |
| `question-characters` | FR-009 | the warning names the title, the text, the earlier text, a reason and the file, with their marks |
| `question-changed` | US6-4 | "Go on with the new state" |
| `question-record-changed` | FR-020 | the record changed, "Go on with the new state" |
| `question-answered` | FR-020 | the question was answered, by whom |
| `question-lost-gone` | row 8, US3-4 | Studio cannot tell how it was answered |
| `form-new` | US5-1, RUL-09 | "Save and approve" |
| `form-change-waiting` | US5-2 | the proposal goes away |
| `form-change-approved` | US5-3 | the current version counts until then |
| `form-change-approved-waiting` | US5-3, FR-036 | the waiting version with its full text, it goes away too |
| `form-ends-others` | US5-2, FR-036 | saving ends these rules, with their full text; one also has a waiting version |
| `form-source-and-links` | US5-4 | the source and the links |
| `form-empty-fields` | US5-5 | what is missing, at the field |
| `form-field-problem` | US5-6 | the problem, at the field |
| `form-kinds-not-fitting` | FR-021 | the kinds that the project does not have |
| `form-free-kinds` | FR-021 | the field for kinds, one per line |
| `form-carriage-return` | D6 | editing removes the carriage return |
| `form-check-characters` | US5-7 | the marks, "Save it anyway" |
| `form-public-statement` | US5-8 | everyone can read the rule there |
| `form-public-later` | US5-8 | Studio asks about public projects after saving |
| `form-takes-away` | FR-040 | public projects lose the rule by saving |
| `form-changed` | US5-10 | "Go on with the new state" |
| `form-project-became-public` | US5-10 | the project is public now, "Go on with the new state" |
| `form-on-its-way` | US5-11 | the save is on its way |
| `form-proof` | row 1, US5-11 | Studio asks for the password in its own window |
| `form-no-proof` | US5-12 | nothing was sent to the agents, "Save and approve" |
| `form-offline` | row 3, US7-4 | Kiblet does not answer, what was written |
| `form-signed-out` | row 2, US7-6 | "Your sign-in to Kiblet has ended", nothing was stored, what was written |
| `form-refused` | US5-12 | the sentence, "Save and approve" |
| `form-separate-yes` | FR-015 | "Save without the public project" |
| `form-lost` | US5-13 | "Check if it was saved" |
| `form-not-stored` | US5-13 | it was not saved, "Save and approve" |
| `form-not-checked` | US5-13 | it could not be checked |
