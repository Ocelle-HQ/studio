# Contract: what the screen sends

Every intent is a `CustomEvent` from `studio-rules-screen` with `bubbles: true` and `composed: true`. It is not
cancelable; a return value has no meaning. `detail` has exactly the listed fields. Identifiers are those of what was on
the screen when the person acted.

| Event | `detail` | Sent by |
|---|---|---|
| `studio-rules-open-item` | `{ kind: 'proposal' \| 'rule' \| 'question', id }` | opening a tile, opening an item from a message, "Read it again" |
| `studio-rule-approve` | `{ version, publicStatement: boolean }` | "Approve", "Approve without the public project" |
| `studio-rule-reject` | `{ version }` | confirming a rejection |
| `studio-rule-stop` | `{ version }` | confirming "Stop this rule" |
| `studio-rule-read-public-preview` | `{ version }` | "Give it to public projects" in an approved rule, reading a preview again |
| `studio-rule-give-to-public` | `{ version }` | "Give it to public projects" in the public-projects modal |
| `studio-question-answer` | `{ question, seen, yes: boolean }` | "Yes, it is decided", "No, leave it out" |
| `studio-rule-save` | `{ rule: string \| null, seenVersion: string \| null, content, publicStatement: boolean }` | "Save and approve", "Save it anyway", "Save without the public project" |
| `studio-rule-check-save` | `{ rule: string \| null }` | "Check if it was saved" |
| `studio-rules-retry` | `{}` | "Try again" |
| `studio-rules-check-address` | `{}` | "Check the address" |
| `studio-rules-sign-in` | `{}` | "Sign in again" |

- `kind: 'rule'` is an approved rule; `id` is then its version in force. For a proposal it is the waiting version.
- `rule: null` means a new rule. `seenVersion: null` means that no version was in force on the screen.
- `content` is the complete rule: `{ text, reason, priority, project: string | null, kinds, paths, source, links }`.
  `project: null` means all projects. `source` and `links` are those of the version that is changed, unchanged.
- `seen` is the identifier of the state of the record that was shown.
- Reading an item again asks for the public preview too, if the item needs one.
- Nothing else is sent. The list of actions without an intent is in FR-013; each has a test that counts zero events.

The host answers by setting `view` and `status` again. There is no reply through the event.

**What the host must do** (for #189 and #191)

1. Count `order` up for each detail, preview and result it supplies (data-model.md).
2. After `studio-rule-*` or `studio-question-answer`, report a result for that item, at least once.
3. If the details change before the person gives the proof, not send the answer: report `no-proof` and supply the new
   details.
4. Keep the element in the page while a form is open or an answer is on its way; drafts live in the element.
