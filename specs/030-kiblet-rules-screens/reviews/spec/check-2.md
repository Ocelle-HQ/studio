---
check: 2
verdict: issues
input_digest: sha256:d194e82421dc141531e3f3111300565720f4c7d3699bb1d75d2ff80795e34419
---

# Spec check 2

"Owner interface" is Kiblet's `openapi/owner.yaml` at `72fabc3`, the commit the spec names.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-2-01 | blocking | spec.md US2-12, US4-3, US4-4, US5-8, FR-006, FR-036 | A yes can take a rule away from public projects, and the screen does not say so. If the version in force is approved for public projects and the new one carries no public statement, the yes ends the old version, and "a newer version needs its own" approval (owner interface, `public-approval`). Until the second yes, public projects get neither version; after "Private projects only", "Not now" or closing, that stays so. US2-12 says only that they "do not get the rule with this yes", which can be read as "they keep the old one". `differs` does not name this either, because the approval is not a content field. | When the version in force is approved for public projects, say before the yes (waiting modal and form) that public projects lose the current version until the person says yes for them too. Say it again in the public-projects modal, next to the button that declines. Add a scenario and a fixture. |
| SPEC-2-02 | note | spec.md FR-017, US3-1 | "Any difference in the data" does not say what is equal. By the owner interface `kinds` and `paths` have no order and can come back in another order, so a plain comparison would report a change after a new read. | Say that another order of kinds or paths is not a difference. |
| SPEC-2-03 | note | spec.md US3-1, US3-2, US3-3, Edge Cases (item disappears) | It is not said which state wins when new data arrives while an answer is on its way or waits for the proof. The item can already be approved or gone from the list before the result comes: "changed", "no longer waits" and "on its way" would all apply. If a clash or an ending rule changes while the password window is open, the host still goes on with the earlier yes. | Say that the answer state wins until the result arrives. Add to the assumptions what the host does if the details change before the proof is given, for example report "not given". |
| SPEC-2-04 | note | spec.md US3-4, US3-6, FR-037 | After a lost approval the item is read again and turns out to be approved. US3-6 then "offers no answer", while FR-037 asks about public projects after every approval. For a question, a stored answer makes it unknown (owner interface: 404), so who answered and how cannot be shown. | Say that a lost approval found stored counts as done, as US5-13 does for a save. For a question, say what is shown when it is gone after a loss. |
| SPEC-2-05 | note | spec.md FR-020, FR-023, US5-6 | Two requirements fit the same case. A save that is refused as unchanged, too long in total or with unknown kinds gets "one general sentence" by FR-020, but by FR-023 the form "shows the problem that the host reports". It is also open whether the screen or the host words it. | Say that FR-020 does not cover problems with the content of a form, and who supplies their words. |
| SPEC-2-06 | note | spec.md US3-5, FR-020, US5-4 | It is not said which actions remain after each refusal. Example: a waiting rule that replaces a version no longer in force cannot be approved, and "Change the text" keeps the link unchanged, so that save is refused as well. Only rejecting, or writing a new rule, works. | List for each refusal the actions that remain, and for this one say what the person can do. |
| SPEC-2-07 | note | spec.md FR-021, US5-3 | Kinds of work are those of the chosen project, but nothing is said for kinds already chosen when the project changes, or for a rule with a kind its project no longer has. If they are dropped silently and none is left, the rule could count for all work. | Say that such kinds stay visible and are named as not fitting, or that the form says which were removed. |
| SPEC-2-08 | note | spec.md US5-10, FR-014, FR-017 | US5-10 lists what may change under an open form, but not whether the project is public. If the project becomes public while the person writes, the statement appears and the next save carries it, without the confirmation other changes need. | Add public reach to US5-10. |
| SPEC-2-09 | note | spec.md US5-7 | After the warning about hidden characters, "a second, explicit action" sends. If the text is edited in between, a new hidden character could be sent without its own warning. | Say that an edit after the warning starts the check again. |
| SPEC-2-10 | note | spec.md FR-004, US7-8 | "New" and "Changes a rule" depend on a version in force, which a waiting version does not carry in the owner interface's list. If only the approved rules could not be read, the tag may be unknown. | Say that the host supplies this fact with the tile, and that the tag is left out when it is unknown. |
| SPEC-2-11 | note | spec.md US3-8, US7-2, US7-5 | A message for a closed modal is shown "above the tabs", but when Kiblet is offline or the sign-in has ended there are no tabs. | Say where the message is in these states, or that it is shown when the tabs return. |
| SPEC-2-12 | note | spec.md US3-10 | "Unless its tile is gone" can mean the tile that has the focus or the tile of the result. In the second reading the focus would jump away from, for example, "Add a rule". | Say that the focus moves only if it was on a tile that is gone. |
| SPEC-2-13 | note | spec.md US1-5, US1-6, US4-6, FR-013 | "Back" occurs only in FR-013. It is not said whether Back and Escape in a confirmation return to the rule or to the mosaic, or where the focus then is. | Add this to US1-5 and US4-6. |
| SPEC-2-14 | note | spec.md US1-4, US3-7 | The "short message" for a success has no end: US3-8 says when a failure message goes away, but nothing does for this one. | Say what ends it, for example the next action or a close button. |

## Findings of check 1

All eight blocking findings (SPEC-1-01 to SPEC-1-08) are resolved as the fix note says. The operator's answer to
SPEC-1-09 is recorded in US7-5, US7-6 and FR-013. SPEC-1-10 to SPEC-1-23 were followed up in the places the note names;
SPEC-2-12 is a remaining ambiguity in the text added for SPEC-1-06.
