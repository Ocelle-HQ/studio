# Data model: The Rules screens

The types are in `packages/studio-rules/src/types.ts`. They describe what the screen shows, not the wire format; #189
may change them. Field names follow Kiblet's owner interface where the meaning is the same. All data is read-only for
the screen.

## Properties of `studio-rules-screen`

| Property | Type | Meaning |
|---|---|---|
| `status` | `'loading' \| 'ready' \| 'error' \| 'offline' \| 'signed-out'` | The whole screen (US7-1, 2, 3, 5) |
| `view` | `RulesView \| null` | Everything else; the last one stays when `status` leaves `ready`, so an open modal stays readable |

```ts
interface RulesView {
  now: string;                 // ISO time
  timeZone: string;            // IANA name
  address: string;             // shown when offline
  projects: Project[];
  proposals: List<Proposal>;
  rules: List<RuleVersion>;    // approved rules, each its version in force
  questions: List<QuestionSummary>;
  details: Detail[];           // what was read after an item was opened
  previews: Preview[];         // public previews, by version
  results: Result[];           // the newest result for each subject
}
type List<T> =
  | { state: 'reading' }                  // never read yet
  | { state: 'read'; items: T[] }         // also while it is read again
  | { state: 'out-of-date'; items: T[] }  // reading again failed (US7-7)
  | { state: 'unread' };                  // could not be read (US7-8)
```

```ts
interface Project { id: string; name: string; public: boolean; kinds: string[] }
interface QuestionSummary {
  id: string; number: number; title: string; file: string;
  hiddenCharacters: string[];  // the fields that Kiblet names (FR-009)
}
```

The host sets `loading` and `error` only while nothing was ever read; later failures are the `List` states. So no modal
is open in these two states.

`waitingCount(status, view): number | null` is proposals plus questions, and `null` while one of them has no items or
`status` is not `ready` (FR-002).

## Rules

```ts
interface RuleVersion {
  id: string; rule: string; number: number;
  state: string;               // 'waiting', 'in-force', …; another value is shown as it is and offers no answer
  text: string; reason: string; priority: string;     // 'P0' is high; another value than P0 and P2 is shown as it is
  project: { id: string; name: string; public: boolean } | null;   // null: all projects
  appliesToPublicProject: boolean;
  kinds: string[]; paths: string[]; source: string | null; links: RuleLink[];
  proposedBy: { name: string; agent: boolean }; proposedAt: string;
  answer: Answer | null;       // an approved rule always has one
  publicApproval: { by: string; at: string } | null;
  hiddenCharacters: string[];  // the fields that Kiblet names
}
interface Answer { yes: boolean; by: string; at: string }
interface RuleLink { kind: string; rule: string | null; version: string | null; part: string | null }
interface Proposal extends RuleVersion { hasVersionInForce: boolean | null }   // null: not known (FR-004)
```

In the mosaic only items with the priority `P0` are moved to the front. Everything else, an unknown priority too, keeps
the order of the data (FR-003).

## Details

```ts
interface Detail {
  kind: 'proposal' | 'rule' | 'question'; id: string; order: number;
  content: 'reading' | 'unread' | 'gone' | …;
}
```

`gone` means: it was read, and the item is not there any more. `content` is otherwise one of:

```ts
interface ProposalDetail {
  version: RuleVersion;
  inForce: RuleVersion | null;                 // of the same rule
  ends: Ending[];                              // versions of other rules that a yes ends
  clashes: { link: RuleLink; other: RuleVersion | null }[];
  partly: { part: string; other: RuleVersion | null }[];     // replaces only this part
}
interface Ending { id: string; version: RuleVersion | null; waiting: Waiting | null }
interface Waiting { id: string; version: RuleVersion | null }
interface RuleDetail { version: RuleVersion; waiting: Waiting | null }
interface QuestionDetail {
  id: string; seen: string; number: number; title: string; file: string; revision: string; decisions: number[];
  reasons: { decision: number | null; words: string; sentence: string | null }[];
  since: string; text: string; earlierText: string | null; hiddenCharacters: string[];
}
```

`version: null` or `other: null` means that the host has no text for it. The screen says so and offers no action that
touches it except rejecting. An item "no longer waits" if its newest detail is `gone`, or if its list was read, it is
not in it, and no detail was supplied since it left.

```ts
interface Preview { version: string; order: number; content: 'reading' | 'unread' | PublicVariant[] }
interface PublicVariant {
  projects: { id: string; name: string }[];                  // empty: public projects made later
  rule: { text; reason; priority; project; kinds; paths; links; hiddenCharacters };
  sourceLeftOut: boolean;
  leftOut: { link: RuleLink; canAppear: boolean }[];
}
```

A private project is found by its `id` in `view.projects` and is listed apart (US4-5). Names are never compared; two
projects can have the same one. An `id` that is not in `view.projects` is shown by its name in the ordinary list, and
the screen does not say that it is private. Tests: a private and a public project with the same name; an unknown `id`.

## Results

```ts
interface Result {
  subject: { kind: 'proposal' | 'rule' | 'question'; id: string } | { kind: 'form'; rule: string | null };
  action: 'approve' | 'reject' | 'stop' | 'give-to-public' | 'answer' | 'save';
  order: number;
  outcome:
    | { is: 'sent' }                                   // the host goes on; also after the proof was given
    | { is: 'proof' }                                  // the host asks for the password in its own window
    | { is: 'no-proof' }                               // nothing was sent to the agents
    | { is: 'refused'; refusal: Refusal }
    | { is: 'fields'; problems: FieldProblem[] }       // only for 'save'
    | { is: 'lost' }
    | { is: 'stored'; version: RuleVersion | null }    // null for a question
    | { is: 'not-stored' }                             // only after "Check if it was saved"
    | { is: 'not-checked' }                            // the check itself failed
    | { is: 'signed-out' };                            // nothing was stored
}
type Refusal =
  | { why: 'answered'; answer: Answer }
  | { why: 'question-answered'; yes: boolean; by: string; at: string }
  | { why: 'newer-version'; next: { kind: 'proposal' | 'rule'; id: string } }   // the version to look at now
  | { why: 'record-changed' } | { why: 'rule-ended' }
  | { why: 'replaced-not-in-force' } | { why: 'reach' } | { why: 'separate-yes' }
  | { why: 'wait'; seconds: number } | { why: 'something-else' };
interface FieldProblem { field: string; problem: 'empty' | 'too-long' | 'too-many' | 'character' | 'path' | 'kinds'
  | 'too-long-in-total' | 'nothing-new' | 'something-else' }
```

A `why` or `problem` that the screen does not know is treated as `something-else`. An `is` that it does not know is
treated as `lost`, never as `stored`.

## Order

`order` is a number from one counter of the host. A detail or a preview takes its number when its read *starts*; a
result takes it when it is supplied. There is one other case: if the public flag of a project in a supplied preview
changes, the host supplies that preview again under a new number, without a new read (contracts/intents.md, host
duty 1). `order` is used as follows:

- A detail or preview with a lower number than the one already shown for that item is ignored.
- A result is new if its `order` is greater than the last one the screen handled for that subject, and greater than the
  greatest `order` in the view at the moment the intent was sent. An older result is ignored.
- After `lost`, a detail (also `gone`) counts only if its `order` is greater than that of the loss. A read that began
  before the answer has a lower number, so it brings no action back, however late it arrives.
- A yes to a rule carries the `order` of the detail and of the preview that were shown (contracts/intents.md).
- After `newer-version` and `record-changed` the order alone does not decide: the details that the host supplies with
  the refusal were read before it and have a lower number (row 5 of the answer table).
- When the screen appears for the first time, results that are there are taken as they are: `sent` and `proof` are "on
  its way"; `stored` gives no message; all others give the message of US3-8. `not-checked` then counts as `lost`.

## Session (the screen's own state)

```ts
interface Session {
  tab: 'proposals' | 'rules' | 'questions';
  modal: Modal | null;
  shown: Snapshot | null;       // what the last render showed; actions take their facts from here
  agreed: Snapshot | null;      // the state the person goes on with; null until the first details are there
  standing: Record<Subject, Sent & { result: Result }>;   // settled results that still decide (below)
  waitingFor: Record<Subject, Sent>;
  handled: Record<Subject, number>;
  drafts: Record<string, Draft>;     // by rule, or 'new'
  messages: Message[];          // above the tabs, and the short message
  later: Message[];             // held back while another modal is open or no tabs are shown
  there: number[];              // the messages at the person's last action, by the `order` of their result
  opener: FocusTarget | null;
}
interface Sent {
  action; sentAt: number;
  about: string;                // the text for the message
  state: Snapshot | null;       // `agreed` when it was sent; null if the screen appeared later
  signedOut: boolean;           // `status` was `signed-out` at some time since then
}
interface Snapshot {
  detail: Detail | null;        // item: its details; form: those it started from; null for a new rule
  preview: Preview | null;      // item: if the yes needs it; public modal: always
  project: Project | null;      // form only: the chosen project
  publicNow: Record<string, boolean | null>;   // by id: each project in the preview, and the rule's own project
}
type Modal =
  | { is: 'item'; kind; id; rule: string | null; step: 'read' | 'confirm-reject' | 'confirm-stop' }
  | { is: 'public'; version: string; after: 'approve' | 'save' | null; takenAway: boolean }   // FR-040
  | { is: 'form'; rule: string | null; step: 'write' | 'check-characters' };
```

### Messages

A new message waits in `later` until the tabs are on the screen without a modal before them. Then it moves to
`messages`. There it replaces each *short message* (after a stored answer, US1-4) whose number is in `there`, and stands
beside the others: they may not have been seen or heard yet. `there` is set at each action of the person while the tabs
are on the screen without a modal. New data is no action.

The messages of US3-8 and US3-9 are never replaced in this way. They stay until what these scenarios name happens.
A message is known by the `order` of its result. Closing a short message removes only that one.

Known limit: the library needs about 0.3 seconds before it announces a new message. If the person acts within that time
after a short message appeared, the next message can replace it before it was announced.

Tests: two results without an action between them (both messages stay, each is announced once), and with one (the second
replaces the first); two results while a modal is open, then closing it; closing the first of two; a message of US3-8
stays when a short message comes after an action.

### What is compared

`sameItem(shown, agreed)` compares two snapshots (plan D4). `agreed` takes over a detail or preview without a question
only when it had none with content: the first arrival is not a change. `reading` and `unread` never replace content in
`agreed`.

A preview without content (missing, `reading` or `unread`) is never a difference; row 14 deals with it. If it comes back
with other content than `agreed` has, that is a change; with the same content it is none. "Go on with the new state"
puts what is shown into `agreed`. If the shown preview has no content then, `agreed` keeps the old one, but only if it
is of the same version. Tests, each for P and U: a preview that had content is `reading` (row 14, without
"Read it again"), then `unread` (row 14, with it), then the same (row 15) or different (row 11, then row 15). For P
also: the details change while the preview is `unread` (row 11, then row 14).

`publicNow` belongs to the preview. It has every project that `preview` names and always the rule's own project, if the
rule has one, also if the preview does not name it. Each has its `public` flag from `view.projects` by `id`, or `null`
if it is not in that list. For U without details the own project is that of the version in the result. `publicNow` is
empty without a preview or without its content. It is taken over, kept and compared together with the preview, for P and
for U. So it is no difference while the shown preview has no content. Otherwise a changed value is a difference (row
11), also if the preview stays the same, with its old number or a new one: a private project that became public would
now get the rule (FR-017). The private projects that are listed apart are those that the preview names and that have
`false` in `shown.publicNow`. The own project is not listed, and not counted among those that get the rule, if the
preview does not name it. Row 11 names it if its flag changed.

*The own flag* is the value of the own project in `shown.publicNow`. While the shown preview has no content, it is the
one in `agreed.publicNow`. If there is none either, there is no flag yet, and the details count.

Tests, each for P and U: `false` becomes `true` while the modal is open; it goes back before the person goes on (no
difference is left), and after it (a new one). Each runs with the old number, and with a new number and the same
content. Also: the value changes while the preview is `unread`. The own flag changes to `false` and to `null` with a
preview that does not name the own project: one that is empty, and one with only a part for later projects (row 11,
which names the project). For P also: such a preview follows after the person went on with `false` (no statement comes
back).

In a form the chosen project is taken from `view.projects`; when the person chooses another one, `agreed.project`
becomes that one as it is shown then. If its public flag changes later, that is a change, also for a new rule.
`publicStatement` is always made from the snapshot.

Closing a modal drops `agreed`. If a modal opens for a subject with an answer on its way or a result that still decides,
`agreed` begins with the `state` of that answer. So a change that came while it was closed is shown as a change.

While `newer-version` or `record-changed` decides, `agreed` takes nothing over by itself, and details are a difference
also if `agreed` has none. This is so in a public-projects modal after an approval, and if the screen appeared later. So
a new version always goes through row 11 first.

### When a settled result stops deciding

| Result | Decides until |
|---|---|
| `lost` | a detail with a greater `order` is there; for a form, `stored` or `not-stored` arrives. `not-checked` ends nothing |
| `signed-out`, in row 2 | the new sign-in (below) |
| `newer-version`, `record-changed` | the person goes on with the new state, the next answer or save is sent, or a detail `gone` with a greater `order` is there |
| `answered`, `question-answered` | a detail with a greater `order` is there |
| `rule-ended` | the person writes it as a new rule or closes the modal |
| `replaced-not-in-force`, `reach`, `separate-yes` | the person goes on with a changed state, or the next answer or save is sent |
| `no-proof`, `wait`, `something-else`, `not-stored`, and the sentence of `signed-out` after row 2 | the next answer or save is sent, or the modal that showed it is closed |
| `fields` | for each field, until it is edited; the rest until the next save |

A detail "is there" when its `content` is neither `reading` nor `unread`. After each of these ends the answers can come
back, if the rows below allow it. When a draft is dropped, the results of its form stop deciding.

*The new sign-in* has happened as soon as `status` is `ready` and was `signed-out` at some time since the answer was
sent (`signedOut`). What came between does not matter: `signed-out`, `offline`, `ready` ends it too. If the result is
there when the screen appears for the first time, `ready` alone is enough.

Tests that reach row 15 again: `signed-out` with `status` going `signed-out`, `ready`; the same with `offline` in
between; the same when the result arrives only after the new sign-in; `newer-version` and `record-changed`, each with
details that have a lower `order` than the refusal, and with details that were read after it. Each of these runs with
the modal open and with the result arriving after closing.

### An item that gets a newer version

A newer version has another `id`. When `newer-version` arrives for the open item, the modal moves to `next`: `kind` and
`id` change, `rule` and `agreed` stay. From then on "the item" and its details are those of `next`. The host supplies
them with the refusal. They differ from `agreed`, so row 5 is over, whatever their `order` is, and row 11 shows the new
state. If they are not there, row 5 offers "Read it again", which asks for `next`. The screen sends no intent by itself.
A form does the same and keeps the draft; "going on" sets the draft's `seenVersion`. Without this refusal a modal never
moves to another version: the item no longer waits (row 8). The public-projects modal becomes the item modal of `next`.

For an item, the refusal is kept in `standing` for `next` instead of the old version, also if it arrives after closing.
If an answer for `next` is on its way or a result decides there already, that one stays and the refusal is dropped. As
long as the refusal decides, everything that would open the old version opens `next`: the message and a tile that is
still there. The intent then names `next`. `agreed` begins with the state that was answered, so row 11 shows the new
version as a change, as in an open modal. A form is opened again from its message, with its draft, and sends no intent.

Tests: the refusal arrives after closing, and the old version is `gone`, answered, or still in the list; in each case
the message opens `next` and leads over row 11 to row 15. The same for a form, and for a public-projects modal without
details. An answer to `next` that was lost before the refusal arrives stays in row 4.

### Which answers a modal offers

The rows are read from top to bottom; the first that is true decides. "For" says which modals a row applies to: P a
waiting rule, R an approved rule, Q a question, U the public-projects modal, F a form.

| # | For | State | Shown | Offered |
|---|---|---|---|---|
| 1 | all | An answer is on its way or needs a proof | "on its way", or "Studio asks for your password in its own window" | closing |
| 2 | all | `status` is `signed-out`, or that result still decides here | "Your sign-in to Kiblet has ended"; after an answer: nothing was stored | "Sign in again", closing |
| 3 | all | `status` is `offline` | Kiblet does not answer | closing |
| 4 | all | A loss still decides | Studio does not know if it arrived; after `not-checked` also that it could not check | "Read it again", closing (F: "Check if it was saved") |
| 5 | all | `newer-version` or `record-changed` still decides, and no details that answer it are there (below) | the sentence for it | "Read it again", closing |
| 6 | P R U F | `rule-ended` still decides | the sentence for it | "Write it as a new rule", closing |
| 7 | P Q R U | P: the details show an answer. All: `answered` or `question-answered` still decides | who, when, how | closing |
| 8 | P R Q U | The item no longer waits ("Details") | that; after a loss also that Studio cannot tell how it was answered | closing |
| 9 | all | Details are being read | what the tile holds; the rest is being read | closing |
| 10 | all | Details could not be read | that | "Read it again", closing |
| 11 | all | `shown` differs from `agreed` | the new state, and that it changed; with the refusal if one still decides | "Go on with the new state", closing |
| 12 | P R | Unknown `state` of the version | the state as it is | closing |
| 13 | P R F | A text that an action touches is missing | that it cannot be shown | the actions that do not touch it: P "Reject"; R "Give it to public projects"; closing |
| 14 | P U | The yes needs a preview that is missing, being read or unread | that | "Read it again", but not while it is being read; P "Reject"; closing |
| 15 | all | Otherwise | the item | all actions |

- Row 5: details answer the refusal if they are there and have a greater `order` than it, or have content that differs
  from `agreed`: another version, or another `seen` of a question. `gone` counts only with a greater `order`.
- Row 14: for P "Read it again" sends `studio-rules-open-item`, which also asks for the preview. For U it sends
  `studio-rule-read-public-preview`. In all other rows "Read it again" sends `studio-rules-open-item`. While the preview
  is being read the action is not offered (US4-3); it is offered when the preview is missing or `unread`.
- An approved rule has an `answer` in its details. That is not row 7: a test with such a rule reaches row 15.
- U has no details of its own after an approval; rows 9 and 10 then do not apply. For a new rule in F they do not
  either.
- For U, "closing" is "Private projects only" or "Not now".
- After a loss in U, "Read it again" asks for the approved rule. If its new details show the approval for public
  projects, it counts as done.

### What a refusal adds

A result that still decides and is not in a row above adds its sentence to rows 9 to 15 and can only take actions away.
What is offered is what the row offers **and** this table allows. So a refusal never brings back "Approve" when a text
or the preview is missing.

| Result | Allowed of the row's actions | Offered in addition, in rows 13 to 15 |
|---|---|---|
| `no-proof`: nothing was sent to the agents (US3-3) | all | none |
| `signed-out`, after row 2: nothing was stored | all | none |
| `wait`, `something-else`, `not-stored` | all | none |
| `newer-version`, `record-changed`, after row 5 | all | none |
| `replaced-not-in-force` | all but "Approve" and "Change the text"; F: all but saving | "Write it as a new rule" |
| `reach` | all but "Approve" | none; "Change the text" opens where it counts |
| `separate-yes` | all but "Approve"; F: all but "Save and approve" | "Approve without the public project" (F: "Save …"), not in row 13; it needs no preview |
| `fields` (F) | all | none; the sentence is at the field |

Tests: each row; each result of this table with rows 11 to 15; `newer-version` and `rule-ended` with the old item gone
from its list; a late detail from before a loss.

### The public statement

`carriesStatement` is true for "Approve" when all of these hold (FR-014): the rule is for one project; it is public; the
version in force, if there is one, is for the same project; the preview is there. For saving: the same without the
preview, and the rule has no links. A person who chose "without the public project" (FR-015) makes it false.

"It is public" means for "Approve": the details say so, and the own flag ("What is compared") is `true` or there is none
yet. For saving it is the flag of the chosen project in the snapshot. With `false` or `null` the yes carries no
statement, needs no preview (row 14 does not apply) and has `preview: null` in `shown`. Then nothing on the screen says
that public projects get the rule with it. A project that the details call private never becomes public by the flag. So
the flag can make a yes cover less, never more.

Tests: the own flag is `true`, `false` and `null`, each with the preview there, being read and unread; `false` with the
first preview; details that say private with the flag `true`.

### What public projects lose

`publicLoss(version, inForce, ends, carries, flag)` gives a list; `flag` is the own flag, for saving that of the chosen
project. It looks at the version in force and at each ending version. Public projects get such a version today if
`publicApproval` is set and `appliesToPublicProject` is true. It is then lost (FR-040), with two exceptions:

- `carries` is true and the version is only for the project of the new version. Then this yes covers every public
  project that gets it. A version for all projects, or for another project, is lost also when `carries` is true.
- The version is only for the project of the new version, and `flag` is `false`. Then no public project gets it. With
  `null` this is not known, so the version is named.

| The yes | What the screen says beside the lost versions |
|---|---|
| carries the statement | the project of this rule gets the new version; the other public projects lose the old one |
| does not, and the new version applies to a public project | public projects lose it, and get the new one only after a separate yes (D14) |
| does not, and it applies to none, or the own flag is `false` or `null` | public projects lose it |

Saving (F) uses the same function and the same sentences, with "by saving". Saving with the statement needs a rule
without links and a version in force for the same project, so usually nothing is lost then. After `separate-yes`,
`carries` is false for the yes without the public project, and the list is made again (FR-015).

`takenAway` of the public-projects modal is true if this list was not empty for the approval or save just before, as it
was when that was sent. A flag that changes later does not change it. The sentence there, that public projects stay
without what they lost, fits in each case (US4-4). A yes that carried the statement is not followed by this modal, so
what the other projects lost is said only before that yes.

Tests, each for "Approve" and for saving where it can happen: with the statement, an ending rule for all projects, one
for another public project and one for the same project (only the last is not lost), and the version in force for the
same project (not lost); without it, all of them. The own flag `false` and `null`, each with a version only for the own
project and with one for all projects. The sentence of each row of the table. `separate-yes` adds what was not lost
before. For U: `takenAway` after an approval and after a save, with and without a loss, and a flag that changes
afterwards.

### Where the focus goes when a modal closes

Applied on `ocelle-dialog-close`, after the element's own update (plan D16).

| Closed by | Focus |
|---|---|
| Escape, the close button, Cancel | what opened it; if it is gone, the next row |
| A result, item still in the tab (same rule or question) | its tile |
| A result, item gone | the tile that took its place, else the last tile, else the selected tab |
| Saving a new rule | "Add a rule" |

### Where the focus goes when nothing closes

If the control with the focus stays and works, the focus stays. Otherwise it moves in the same update. The *start line*
is the first line of a modal or of a state of the screen; it names the item or the state and takes the focus by script.

| Change | Focus |
|---|---|
| An answer or save is sent (row 1) | start line |
| Another row of the table above applies: a result, changed or missing data, offline, sign-in ended | start line |
| "Go on with the new state", "Read it again" | start line |
| "Reject" or "Stop this rule" opens the confirmation | start line of the confirmation |
| Back or Escape in the confirmation | the action that was pressed (US1-5) |
| The form opens; the check for hidden characters opens | the text field; start line of the check |
| The form or the host finds a problem with a field | the first such field; for kinds, the first toggle |
| A kind that does not fit is switched off and disappears | the next toggle, else the one before, else the project field |
| The public-projects modal takes the place of another | its start line (US4-3) |
| A message above the tabs is closed or settled while the focus is in it | the selected tab |
| `status` changes and no modal is open | start line of the new state; back to `ready`: the selected tab |

## Drafts

```ts
interface Draft { text; reason; priority; project: string | null; kinds: string[]; paths: string[];
  source: string | null; links: RuleLink[]; seenVersion: string | null; withoutStatement: boolean;
  charactersSeen: boolean; edited: string[] }             // the fields the person has changed
```

A draft is made when the form opens. It is dropped when the save is stored, or when the person closes the form and no
result is awaited. While a save has no known result, every way into a form opens that form again. Any edit sets
`charactersSeen` to false.

A text field turns every carriage return into a line feed as soon as it gets the value. So the draft keeps the original
of `text`, `reason`, kinds and files until the person edits that field. Opening the form or changing only the priority
saves them character for character. If the original has a carriage return, the form says at that field that editing
removes it. Tests: change only the priority of a rule whose text has a lone carriage return and whose reason has line
breaks; edit such a text.

## Hidden characters

`pieces(text): Piece[]`, where joining all `piece.text` gives the text again (property test over random texts).

A character is *hidden* if it has one of the Unicode properties `Default_Ignorable_Code_Point`, `Cc`, `Cf`, `Zl`, `Zp`
or `Cn` (a code point that Unicode gives no meaning), or is one of the blank signs U+2800, U+1D159 and U+16FE4. These
are the exceptions:

- a line feed, a tab, and a carriage return with a line feed after it;
- the visible signs that are `Cf`: U+0600 to U+0605, U+06DD, U+070F, U+0890, U+0891, U+08E2, U+110BD and U+110CD;
- every part of an ordinary emoji: a sequence of the Unicode set `RGI_Emoji` without tag characters. The flags made with
  tag characters are in that set and stay hidden characters, as in Kiblet.

A space other than U+0020 (`Zs`) is hidden when it is next to another space. A rule by property does not miss what no
list names, such as U+00AD, U+206A, U+FFF9 or U+1D173. A test runs over every code point of these properties and shows
that each is marked, or is one of the exceptions. Tests for `Cn` by name: U+0378 and U+FFFF get the mark with their
number and the warning. Which code points are `Cn` depends on the Unicode version of the browser. If Kiblet has another
version, its named fields still give the warning (FR-010).

| Piece | When | Shown | Warning |
|---|---|---|---|
| `plain` | everything else, one or two spaces, line feeds, ordinary emoji sequences, one unusual space alone | as it is | no |
| `hidden` | a hidden character as defined above | the character in a box of its own, then a mark with its name (plan D5) | yes |
| `spaces` | three or more ordinary spaces in a row | the spaces, then a mark "5 spaces" | no |
| `tabs` | one or more tabs | the tabs, then a mark "tab" or "3 tabs" | no |

A mixed row of three or more ordinary spaces and tabs gives one `spaces` or `tabs` piece per kind. A hidden character
without a name of its own is named by its number, "character U+2063". The warning for a field appears if `pieces` finds
a hidden one or Kiblet names the field; if only Kiblet does, the words say that Studio could not mark the place (US2-6).

The sentence "… is public now" or "… is private now" (row 11) shows the name of a project, so a hidden character in that
name gives the warning before it, also when the preview itself is not shown (FR-009). Tests, each for P and U: a changed
flag of a project with such a name; for P also while the own project is private.
