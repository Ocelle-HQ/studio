# Squad round 1: fixes 2

The three unresolved rows of `verify-1.md`, and its note on PLAN-VISUAL-1-004. Nothing is disputed. `spec.md` is not
changed.

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-CORRECTNESS-1-001 | fixed | data-model.md "What is compared" (a preview without content is no difference, row 14 decides; tests); plan.md D4 |
| PLAN-FRESH-1-001 | fixed | data-model.md "When a settled result stops deciding" (*the new sign-in*, tests), `Sent.signedOut`, "What a refusal adds"; contracts/intents.md host duty 7 |
| PLAN-FRESH-1-004 | fixed | data-model.md § Order, row 5 with its note, "What is compared" (last two paragraphs), "An item that gets a newer version", `Sent.state`; contracts/intents.md (`studio-rules-open-item`), host duty 6 |
| PLAN-VISUAL-1-004 (note) | fixed | contracts/story-catalogue.md: 7 new rows, now 1, 41, 33 and 33 per phase, 108 in all; plan.md Scale/Scope |

The new stories are `form-proof`, `form-no-proof`, `form-offline` and `form-signed-out` from the note, and three more
that were missing: `question-record-changed` (FR-020), `form-separate-yes` (FR-015) and `waiting-signed-in-again`
(US3-8, US7-6).

## The walk through the answer table

A small model of the table was run outside the repository. It is not evidence for the code, which does not exist yet. It
tried every order of results, `status`, details and previews, with the modal open and closed, for P, R, Q, U with and
without details, and F. It checked three things: a yes is offered only for details, and a preview if one is needed, that
are shown and agreed; row 11 never appears because of a preview without content; and from each state a host that follows
its duties leads back to an action or to an answered or gone item. It found no violation in the final rules. With the
old rule for previews, for details with a lower `order`, or for a refusal after closing, it showed the reported fault.
The old rule for the sign-in was judged by hand only: the model's host may end the sign-in again, which hides the fault.

| Result | Open | Arrived after closing |
|---|---|---|
| `sent`, `proof` | row 1 until the next result | the same when opened |
| `stored` | the modal closes, or U opens | message; the item opens as new |
| `no-proof`, `wait`, `something-else`, `not-stored`, `fields` | rows 7 to 15 with the sentence; all actions of the row | the same; changed data is shown in row 11 |
| `lost`, `not-checked` | row 4 until a read that began later; F until the check answers | the same |
| `signed-out` | row 2 until the new sign-in, then rows 7 to 15 with the sentence | the same; after the new sign-in only the sentence |
| `answered`, `question-answered` | row 7, only closing (intended) | the same |
| `rule-ended` | row 6, "Write it as a new rule" | the same |
| `newer-version`, `record-changed` | row 5 without new details, row 11 with them, then rows 12 to 15 | the message opens `next` (or the question), then the same |
| `replaced-not-in-force`, `reach`, `separate-yes` | rows 7 to 15 with fewer actions | the same |

Not in the model, and read by hand only: rows 12 and 13 and the lists behind row 8, which only take actions away and end
when the data changes; a second newer version after the first; a result for `next` that is there before the refusal; and
the chosen project of a form.

The walk found four more gaps, which are closed in the same places:

- A sign-in result that arrives after the new sign-in would have locked the item. It now only adds its sentence. This
  sentence also stays after the new sign-in, because US3-8 wants it when the item is opened from the message.
- `agreed` was lost on closing, so a change that came meanwhile was not shown as one. It now begins with the answered
  state.
- A public-projects modal without details had nothing to compare the new version with, so it would have stayed in row 5.
  While such a refusal decides, details now count as a difference there too.
- A refusal for the old version could have hidden a lost answer to the new one. The loss now stays.
