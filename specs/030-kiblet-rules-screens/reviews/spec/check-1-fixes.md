# Spec check 1: fixes

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-1-01 | fixed (table of all intents with their facts; list of what stays in the screen; the US1 test expects two intents) | spec.md FR-013, US1 independent test, SC-002 |
| SPEC-1-02 | fixed (asked after every approval or save that needs it; own words for one public project; RUL-08 scenario; focus) | spec.md US1-4, US2-12, US4-1 to US4-4, US4-7, FR-034, FR-037, Differences |
| SPEC-1-03 | fixed (preview in the waiting modal, no such yes without it; a save carries the statement only if the rule has no links, otherwise Studio asks afterwards with the preview) | spec.md US2-10, US5-8, FR-014, Edge Cases |
| SPEC-1-04 | fixed (details being read, details failed; the first arrival is not a change) | spec.md US2-14, US2-15, FR-006, Assumptions |
| SPEC-1-05 | fixed (form states; a lost save can only be checked, and no other save is offered until its result is known; fields of US5-7 listed) | spec.md US5-7, US5-10 to US5-14, FR-018, FR-038, Edge Cases |
| SPEC-1-06 | fixed (one scenario for each kind of result, and the focus) | spec.md US3-7 to US3-10, FR-018 |
| SPEC-1-07 | fixed (versions that go away are shown before approving, stopping and saving) | spec.md US2-9, US4-6, US5-2, US5-3, FR-006, FR-017, FR-036 |
| SPEC-1-08 | fixed (a click outside does nothing in every modal) | spec.md US1-6, US5-9, Differences |
| SPEC-1-09 | answered (operator, 2026-12-30, "Message with button": the screen says that the sign-in has ended and offers "Sign in again"; the button only tells the desktop app to open its own window; no password field) | spec.md US7-5, US7-6, US3-8, FR-013, FR-020, FR-039, Differences |
| SPEC-1-10 | fixed | spec.md FR-035, FR-037, FR-039 |
| SPEC-1-11 | fixed | spec.md US4-5 |
| SPEC-1-12 | fixed | spec.md US2-13, FR-006 |
| SPEC-1-13 | fixed (words from the prototype where it has them; the empty "Approved" has new words) | spec.md US1-8, US6-5 |
| SPEC-1-14 | fixed (one focus rule) | spec.md FR-034, US1-4, US1-6 |
| SPEC-1-15 | fixed | spec.md US3-3 |
| SPEC-1-16 | fixed | spec.md FR-011, FR-012 |
| SPEC-1-17 | fixed (a value that follows from the data, not an intent) | spec.md FR-002 |
| SPEC-1-18 | fixed (defined by a version in force) | spec.md FR-004 |
| SPEC-1-19 | fixed (names and the file of a record are checked) | spec.md FR-009 |
| SPEC-1-20 | fixed (a sentence in the question) | spec.md US6-1, Differences |
| SPEC-1-21 | fixed | spec.md US7-1, US7-7, US7-8, FR-039 |
| SPEC-1-22 | fixed | spec.md Differences ("Other words or behaviour") |
| SPEC-1-23 | fixed (words that must not be used; what stays visible and reachable) | spec.md FR-026, Edge Cases |

Not from a finding: US2-8 no longer says that both rules count when the other rule is not in force. FR-005 and "Component
gaps" record what was measured in a browser with the vendored library.
