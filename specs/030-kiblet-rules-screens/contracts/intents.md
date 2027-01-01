# Contract: what the screen sends

Every intent is a `CustomEvent` from `studio-rules-screen` with `bubbles: true` and `composed: true`. It is not
cancelable; a return value has no meaning. `detail` has exactly the listed fields. Identifiers are those of what was on
the screen when the person acted.

| Event | `detail` | Sent by |
|---|---|---|
| `studio-rules-open-item` | `{ kind: 'proposal' \| 'rule' \| 'question', id }` | opening a tile, opening an item from a message, "Read it again" (but not in row 14 of the public-projects modal) |
| `studio-rule-approve` | `{ version, publicStatement: boolean, shown }` | "Approve", "Approve without the public project" |
| `studio-rule-reject` | `{ version }` | confirming a rejection |
| `studio-rule-stop` | `{ version }` | confirming "Stop this rule" |
| `studio-rule-read-public-preview` | `{ version }` | "Give it to public projects" in an approved rule, "Read it again" in row 14 of the public-projects modal |
| `studio-rule-give-to-public` | `{ version, shown }` | "Give it to public projects" in the public-projects modal |
| `studio-question-answer` | `{ question, seen, yes: boolean }` | "Yes, it is decided", "No, leave it out" |
| `studio-rule-save` | `{ rule: string \| null, seenVersion: string \| null, content, publicStatement: boolean, shown }` | "Save and approve", "Save it anyway", "Save without the public project" |
| `studio-rule-check-save` | `{ rule: string \| null }` | "Check if it was saved" |
| `studio-rules-retry` | `{}` | "Try again" |
| `studio-rules-check-address` | `{}` | "Check the address" |
| `studio-rules-sign-in` | `{}` | "Sign in again" |

- `kind: 'rule'` is an approved rule; `id` is then its version in force. For a proposal it is the waiting version.
- `rule: null` means a new rule. `seenVersion: null` means that no version was in force on the screen.
- `content` is the complete rule: `{ text, reason, priority, project: string | null, kinds, paths, source, links }`.
  `project: null` means all projects. `source` and `links` are those of the version that the form was opened with, unchanged,
  also after "Go on with the new state".
- After the refusal `newer-version`, `kind` and `id` of `studio-rules-open-item` are those of `next`, also when the item
  is opened from its message (data-model.md, "An item that gets a newer version").
- `seen` is the identifier of the state of the record that was shown.
- `shown` is `{ detail: number | null, preview: number | null }`: the `order` of the details and of the public preview
  that were on the screen (data-model.md, "Order"). `detail` is `null` for a new rule and in a public-projects modal
  without details; `preview` is `null` when the yes needs none.
- Reading an item again asks for the public preview too, if the item needs one. So a waiting rule in row 14 sends
  `studio-rules-open-item`. "Row 14" is the one of "Which answers a modal offers" in data-model.md: the preview is
  missing or could not be read. While it is being read, "Read it again" is not offered there. For FR-013 this is "read
  an item again"; "read the preview again" in FR-013 means the public-projects modal.
- Only events whose name starts with `studio-` are part of this contract, and no other `studio-` event is sent. The list
  of actions without an intent is in FR-013; each has a test that counts zero `studio-` events.
- The library's own `ocelle-*` events also leave the screen, because they bubble and are composed. They are not part of
  the contract: a host must not use them and must not cancel them (a cancelled `ocelle-dialog-close-request` would keep
  a modal open).

The host answers by setting `view` and `status` again. There is no reply through the event.

**What the host must do** (for #189 and #191)

1. Number details, previews and results from one counter (`order`, data-model.md). A detail or preview gets its number
   when its read starts, a result when it is supplied. As soon as a read starts, also after an intent, supply `reading`
   under its number. When the public flag of a project in a preview, or of the project
   of its rule, changes and that preview was supplied with content, supply `projects` and that preview under a new number
   in the same `view`, never `projects` alone. A read of this preview that began before the change has a lower number and is ignored; start it again.
2. After `studio-rule-*` or `studio-question-answer`, report a result for that item, at least once. The refusals `reach`
   and `replaced-not-in-force` belong to an approval or a save; for a yes for public projects report `something-else`.
3. If the details or the public preview change before the person gives the proof, also if only a flag of duty 1 does,
   not send the answer: report `no-proof` and supply the new data.
4. Compare `shown` before it sends a yes. If it already has a detail or a preview with a greater `order` that differs
   from the one shown, in more than `order` and the order of kinds or files, it sends nothing, reports `no-proof` and
   supplies the new data. The public flags that belong to the number of a preview (duty 1) count as its content. This
   holds also when no proof is needed.
5. If an item that is read again is not there any more, supply its detail with the content `gone`.
6. With the refusal `newer-version`, name the version to look at (`next`) and supply its details, and its public preview
   if it needs one. With `record-changed`, supply the new details of the question. Their `order` may be lower than that
   of the refusal, because they were read before it.
7. With a result `signed-out`, set `status` to `signed-out` too, and to `ready` after the new sign-in. Other values may
   come in between, such as `offline`.
8. Keep the element in the page while a form is open or an answer is on its way; drafts live in the element.
9. With the result `stored` of an approval or a save, if its version applies to a public project and has no approval for
   those, supply the public preview of this version in the same `view`, or `reading` until it is there. The screen asks
   about public projects then and sends no intent for it (data-model.md, row 14). Do the same with the details that show
   after a loss that such an approval was stored.
10. Supply lists and details again when the public flag of a project changes, so that they and `projects` say the same.
    An approved rule shows what its details say; `projects` only decides whether the screen may say that public
    projects do not get it yet. Supply lists in the order in which they were read: a list has no number.
11. After every result `stored`, and after details that show that a lost answer was stored, read the list that it changes
    again, and the details of the item if it is still there. If a list shows a yes for public projects that the supplied
    details do not have, read these details again too: the open question goes by the details. Do the same if a list
    shows that an open item was answered or does not count any more, and its details do not say so yet: until then an
    answer is still offered, and Kiblet refuses it.
    Start both after the answer was stored: a read that began before it has a lower number and does not count. Until
    then the screen says only what the result says.
12. Keep supplying the details of an item that was opened while the element is in the page, or `gone` or `unread` for it,
    and those of the version that a refusal `newer-version` named. A form that is opened again or comes back sends no intent and waits for them.
