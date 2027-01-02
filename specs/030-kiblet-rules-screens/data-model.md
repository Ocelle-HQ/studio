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
  | { is: 'public'; version: string; after: 'approve' | 'save' | null; takenAway: boolean;   // FR-040
      answer: Answer | null }                  // only after a loss that was stored after all: by whom, when
  | { is: 'form'; rule: string | null; step: 'write' | 'check-characters' };
```

### Messages

A new message waits in `later` until the tabs are on the screen without a modal before them. Then it moves to
`messages`. There it replaces each *short message* (after a stored answer, US1-4) whose number is in `there`, and stands
beside the others: they may not have been seen or heard yet. `there` is set at each action of the person while the tabs
are on the screen without a modal. New data is no action.

The messages of US3-8 and US3-9 are never replaced in this way. They stay until what these scenarios name happens.
A message is known by the `order` of its result. Closing a short message removes only that one.

- A result that the open modal could not show, because row 1, 2 or 3 was there, gets its message when the modal closes.
- If the item is opened by its tile and not by its message, the message stays for as long as the result decides.
- **A message says little.** What was stored is always true; what follows from it is not. So the message about an
  approval has one of three forms, and one about a loss that was stored names who approved it and when instead of
  "Approved.":

  | Form | Says | When |
  |---|---|---|
  | *not public yet* | "Approved", that public projects or this project do not get it yet, and that it can be given to them in the tab "Approved" (US3-7) | the modal was closed when the result came, the version still needs that yes, its own flag is not `false` or `null`, and nothing has cut the message |
  | *agents get it* | "Approved. Your agents get it from now on." | the version needs no yes for public projects when the result comes, and nothing has cut the message |
  | *short* | only "Approved.", or who and when | in every other case. Always if the question about public projects took the place of the modal (US4-3): it has said the rest |

- *What cuts a message.* It becomes *short*, for good: no sentence comes back. It is cut as soon as one of these is
  there, also in the same update as its result: an answer about this version that was sent after the approval, whatever
  comes of it, or any other result about it (a refusal that names a newer version too); newest details or a list, each
  read after the result, that show that the version is gone, is not in force, or (*not public yet*) has the yes for
  public projects or needs none; a list that has a newer version of the same `rule`; for *not public yet* also an own flag in `view.projects` that is `false` or `null`,
  or for all projects that none is public; for *agents get it* also a list, or details read after the result, that show
  that the version needs a yes for public projects.
  An item that left its list counts as gone, as in row 8. Data that are missing, being read or unread cut nothing. The
  comparison is by the version, never by the text. A message that is cut later is not announced again.
- The message about a yes for public projects says only "Approved for public projects.", for one project and for all.
- The messages of US3-8 say what happened. What the person can do is added until newer details show the item `gone`,
  answered, or with a state that is not one that waits (P) or not in force (R, U), or it left its list; after a yes for
  public projects also until its own flag in `view.projects` is `false` or `null`, or for all projects until none is
  public. Then that part goes for good.
- Details from before the result do not count for any message. After an approval the same version can still have details
  as a waiting rule: newer ones with content count, but `gone` does not, because it only stopped waiting.
- A lost approval whose modal is closed: if newer details show that the rule was approved and that public projects still
  need a yes (row 7), a short message takes the place of the one about the loss. It says who approved it and when, that
  public projects do not get it yet, and that it can be given to them in the tab "Approved". It is announced and counts
  as a new message, so its number is not in `there`. If the own flag is `false` or `null`, it says only who and when.

Known limit: the library needs about 0.3 seconds before it announces a new message. If the person acts within that time
after a short message appeared, the next message can replace it before it was announced. The same holds if new data
change a message within that time: it can then stay unannounced.

Tests: two results without an action between them (both messages stay, each is announced once), and with one (the second
replaces the first); two results while a modal is open, then closing it; closing the first of two; a message of US3-8
stays when a short message comes after an action. Also: a result that arrives in row 1, 2 or 3 and is not shown before
the modal closes, and one that was shown (no message); a message whose item is opened by its tile and closed again; two
rules with the same text, of which one was approved and the other given to public projects; a lost approval that is
settled after closing, with and without a missing yes for public projects. After `stored`, and after a loss that was
stored: U ends in row 8, 10a (a), 10a (b), 11a and 12, for one project and for all, then it is closed: the message
is *short*. Every end of U does that: each row, each refusal, a loss, and closing while its yes is on its way with each
result that can come later. A message of a closed modal, for each thing that cuts it, alone and in the same update, and
then data that would allow the sentence again: it stays short and is not announced again. `no-proof`, `something-else`,
`reach` and `separate-yes` after closing, then the item is gone or was answered; with old details of the waiting rule;
and with a list and details that the host takes away: nothing is cut.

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
| `stored` | a detail with content and a greater `order` is there. Until then row 8 applies, or row 9 after "Give it to public projects", because that rule stays; there `unread` with a greater `order` gives row 10 |
| `rule-ended` | the person writes it as a new rule or closes the modal. After closing the item counts as being read (row 9) until a detail with a greater `order` is there; `unread` with a greater `order` gives row 10 |
| `replaced-not-in-force`, `reach`, `separate-yes` | the person goes on with a changed state, or the next answer or save is sent |
| `no-proof`, `wait`, `something-else`, `not-stored`, and the sentence of `signed-out` after row 2 | the next answer or save is sent, or the modal that showed it is closed |
| `fields` | for each field, until it is edited; the rest until the next save |

A detail "is there" when its `content` is neither `reading` nor `unread`. After each of these ends the answers can come
back, if the rows below allow it. When a draft is dropped, the results of its form stop deciding.

*The new sign-in* has happened as soon as `status` is `ready` and was `signed-out` at some time since the answer was
sent (`signedOut`). What came between does not matter: `signed-out`, `offline`, `ready` ends it too. If the result is
there when the screen appears for the first time, `ready` alone is enough.

*A loss that ends without an answer.* If details end a loss and show that the item can still be answered as before (P and
Q still wait, R is still in force, U still needs its yes), the answer was not stored. From then on the loss decides like
`not-stored`: the modal says so, it is announced, and the actions are back, until the next answer is sent or the modal is
closed. If the details differ from `agreed`, row 11 has this sentence too. After closing, the message about the loss says the
same and what the person can do. A form has `not-stored` from its check. Tests, for P, R, U and Q: the words, the
announcement, with the modal open and closed; and none of it if the details show an answer, an end or a yes.

Tests that reach row 15 again: `signed-out` with `status` going `signed-out`, `ready`; the same with `offline` in
between; the same when the result arrives only after the new sign-in; `newer-version` and `record-changed`, each with
details that have a lower `order` than the refusal, and with details that were read after it. Each of these runs with
the modal open and with the result arriving after closing. Also: the item is opened again after `stored` and after a
closed `rule-ended`, each before and after newer details: no yes is offered before them.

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
| 4 | all | A loss still decides | Studio does not know if it arrived; after `not-checked` also that it could not check | "Read it again", but not while it is being read; closing (F: "Check if it was saved") |
| 5 | all | `newer-version` or `record-changed` still decides, and no details that answer it are there (below) | the sentence for it | "Read it again", but not while it is being read; closing |
| 6 | P R U F | `rule-ended` still decides | the sentence for it | "Write it as a new rule", closing |
| 7 | P Q R U | P: the details show an answer. All: `answered` or `question-answered` still decides | who, when, how; P: also if public projects still need a yes (below) | closing |
| 8 | P R Q U | The item no longer waits or counts ("Details") | that, in words for the case (below) | closing |
| 9 | all | Details are being read | what the tile holds; the rest is being read | closing |
| 10 | all | Details could not be read | that | "Read it again", closing |
| 10a | U | The question is over (below) | that public projects have the rule already, or that no public project needs this yes | closing |
| 11 | all | `shown` differs from `agreed` | the new state, and "This rule has changed"; with the refusal if one still decides | "Go on with the new state", closing |
| 11a | U | The own flag is `null` | Studio does not know this project any more, so it cannot give it the rule | closing |
| 12 | P R U | Unknown `state` of the version; U only with details | the state as it is | closing |
| 13 | P R F | A text that an action touches is missing | that it cannot be shown | the actions that do not touch it: P "Reject"; R "Give it to public projects"; closing |
| 14 | P U | The yes needs a preview that is missing, being read or unread | which of the three (below) | "Read it again", but not while it is being read; P "Reject"; closing |
| 15 | all | Otherwise | the item | all actions |

- Row 5: details answer the refusal if they are there and have a greater `order` than it, or have content that differs
  from `agreed`: another version, or another `seen` of a question. `gone` counts only with a greater `order`.
- Row 14: for P "Read it again" sends `studio-rules-open-item`, which also asks for the preview. For U it sends
  `studio-rule-read-public-preview`. In all other rows "Read it again" sends `studio-rules-open-item`.
- Row 11: if the version shown is not one that waits (P) or not in force (R, U), the box also says its state, in the
  words of row 12. The line that the change is in details that are not shown is then not needed. Tests, by the words: P,
  R and U, each for one project and for all, with a state that Studio does not know.
- *Row 11 shows what follows "Go on".* Everything that stands beside the yes or the save in the next row is there in row 11
  already, and nothing there says otherwise: what ends, what public projects get or lose, the public statement or preview,
  the version that waits. "Go on" ends a refusal, so row 11 describes the yes or the save without that refusal. This holds
  for P, R, Q, U and F, whichever refusal stood. Only the controls and what the refusal itself says can differ.
  One exception: while `newer-version` decides, R and U do not say who does not get the rule yet, so that can come after
  "Go on". It is no warning about the yes or the save.
- "The change is in details that are not shown here" is only said if nothing on the screen differs from what was there for
  `agreed`, whatever the lists say by now. In F that counts for every part: what ends, the public statement, the losses, the
  version that waits. If the version in force went away, F says "No version of this rule counts now.", also beside other
  changes.
  Tests, for each modal and after each refusal that leads to row 11, with each part of the details changed alone: what is
  there after "Go on" was there before it; the sentence is there only if nothing else differs.
- An approved rule has an `answer` in its details. That is not row 7: a test with such a rule reaches row 15.
- U has no details of its own after an approval; rows 9 and 10 then do not apply. For a new rule in F they do not
  either.
- For U, "closing" is "Private projects only" or "Not now" in rows 9, 10, 11, 14 and 15. In all other rows there is
  nothing to say yes to, or the yes is out already. Then only the close button is there.
- After a loss in U, "Read it again" asks for the approved rule. If its new details show the approval for public
  projects and the version is in force, it counts as done. If it is not in force, the modal stays: row 12, no message.
- The screen sends no intent by itself for a preview that is missing after an approval. The host supplies it with the
  result (contracts/intents.md, host duty 9).

**When the public question is over (rows 10a and 11a).** Row 10a is read before row 11, so it also applies to details
that come first after an approval and to a change that the person has not confirmed. The row itself does not change
`agreed`.

- *(a)* The details show the approval for public projects, and the version is in force: they get the rule already. The
  modal says by whom it was approved for them and when.
- *(b)* The version applies to no public project, or the own flag is `false`. For a version for one project that is in
  force: the project is private and has the rule without this yes. In every other case only: no public project needs
  this yes. A version that is not in force gets no sentence that a project has it.

If the data goes back to what was agreed, the question comes back. If it goes to something else, row 11 follows. An own
flag that changes to `null` leads to row 11 first, then to row 11a. If it was `null` from the start, row 11a is there at
once. A stopped rule or a replaced version is row 8; a state that is not in force is row 12, also with an approval for
public projects. In rows 10a and 11a the modal shows the text of the rule, but not what public projects would get.

Tests: the approval in first details, in details that come later, and after "Go on with the new state"; the version
applies to none, for one project and for all, in force and not; the own flag `false` and `null`, from the start and
later, each back to `true`; a stopped rule with and without a list entry, and one with an approval for public projects.
In each no yes is offered or sent.

A result that has ended does not count for row 11 of U. The warning about hidden characters names only what the modal
shows, so not a refusal that row 7 replaced. A loss that was there before the screen gets row 7 and no message.

**The first line and the title of U.** They say only what the screen knows in that row.

| Row | First line | Title |
|---|---|---|
| 9, 10, 11, 14, 15 | for all projects: the private projects follow it already; for one: no project gets it yet | the question (rows 9 and 10: only while a yes can come, below) |
| 10a | what row 10a says, in short | names public projects, asks nothing |
| 1 to 8, 11a, 12 | names the rule, not who has it | names public projects, asks nothing |

In row 9 after "Give it to public projects", and in row 11 when the own flag is `null` or the version shown is not in
force, the line for rows 1 to 8 is used. "You approved it" stays true in every row after an approval, except after a
loss that turned out to be stored: there the line says who approved it and when. Tests: the first line and the title in
each row, for one project and for all; after a loss, after a stop, and with each own flag.

**Row 7.** For P the details decide. If they show an answer, the modal says who, when and how from them, whatever result
still stands, and does not show the sentence of that result. The refusal gives these facts only if the details have no
answer. If the details show an approval, and the version is in force, applies to a public project and has no approval for
those, row 7 also says that public projects do not get it yet and that it can be given to them in the tab "Approved"
(FR-037). For a version for one project this needs the own flag `true` too ("The public statement"); with `false` or
`null` row 7 says only who, when and how. A lost approval of the open modal does not come to row 7 in this case (next
paragraph). Tests: each result that can stand
there, then details with an answer of somebody else; a yes and a no; with and without the missing yes for public
projects; the own flag `true`, `false` and `null`; an approved version that is not in force any more: nothing about
public projects or the tab "Approved".

**What the newest data allow.** A sentence, a heading or a label may speak of a yes, or of something that is still to
come, only while that can come. One place in the code decides this for all modals and messages, from the row, the state
of the version and the own flag. It cannot come

- in rows 6, 7, 8 and 12 of P, R and U, and in rows 10a and 11a of U;
- in every row, if the version shown is not one that waits (P) or not in force (R, U);
- in row 11 of U, if the own flag is `null`: row 11a follows, so no yes can come.

The tags of a tile follow the same rule: a listed version that is not in force has no tag "Private projects only" or "No
project gets it yet". The tag "Public project" stays, because it only says what the project is. In rows 1 to 5 the sentence about the sign-in, the connection or the result stays as it is, also "before you
answer". The label of the button that closes stays as the table of rows says. In row 7 the own flag is the one of
`view.projects`. The title of a waiting rule that is gone or answered does not say that it waits.

**After an answer about an approved rule.** From the moment an answer about the version is sent until its result decides
no longer, its tile and R leave out everything in the form of "yet": the tags "Private projects only" and "No project
gets it yet", the sentence that the project does not get it yet, and the value "Do not get it yet". What public
projects have already stays. This is so for a yes for public projects and for a stop, on its way, stored, lost or
refused. What was read about public projects stays known (next paragraph). After `newer-version` this also holds for the version
that the refusal names, while the refusal decides. Row 7 of P follows the same rule for what it says about public
projects. A refusal after which the answer did not
count (`no-proof`, `wait`, `something-else`) brings them back when it no longer decides. Tests, by the words, for one
project and for all: the tile and R after each result, before and after new data, with the list first and with the
details first.

**What was read about public projects stays known.** For each approved version Studio keeps in one place whether a yes
for public projects can still come. It cannot come any more as soon as one of these says so: a stored yes for public
projects, also one that details show after a loss; details with content in which the version has that yes or is not in
force; details that are `gone`; the list, if it shows that yes or the version is not in force. It does not
matter whose yes it is, or if a modal was open. Details or a list that are missing, being read or unread change nothing.
Only details with content and a greater `order` than the last thing that was noted, which show that the yes is still
needed, bring the question back; a list alone never does. What a list says is noted with the greatest `order` known when
it came.

Final are only that yes and the end of a version. That a version needs *no* yes for public projects is not final: a
project can become public at any time. So it is never kept, whether a list or details say it. Studio asks
`view.projects` each time: for a version for one project its own flag, for one for all projects whether any project
there is public.

- If the own flag is `false`, or no project is public, nothing says "yet": not the tile, R, row 7 of P, or rows 9 and
  10 of U.
- Otherwise the version that is shown decides, if no yes and no end is known: on the tile that of the list; in R that of
  the details, and before any were read that of the list. An own flag `null` hides nothing on the tile and in R. Row 7
  of P, U and the messages need `true`.
- If the content that U showed last needs no yes, U asks nothing in rows 9 and 10.
- R leaves out "Public projects: None" while a public project is there for the version.

The tile, R, row 7 of P and U all ask this one place before they say "yet". For U this is so in rows 9 and 10: if no yes
can come, or the own flag is `false` or `null`, the first line and the title are those of rows 1 to 8, and what public
projects would get is not shown. So the open question never takes back "Public projects get this rule already".

Tests, by the words, for one project and for all, in the tile, R, row 7 of P and U: each way in which it can become
known, with the modal open and closed; after each of them `reading`, `unread`, a missing detail, an old list, a list
that is `unread`; then newer details that show the yes as needed again, which bring it back. The same after a stop.
Also a project that becomes public, and one that becomes private, with the host's duties kept: the rule was never opened,
or was read before; the new list first and the details of before the change after it, and the other way round; the new
read is `reading`, `unread` or missing; the old list as a new object in between.

**What was read of a version stays known.** The same holds for the version itself, in the same place in the code: whether
a waiting one can still be answered, and whether an approved one still counts. It cannot be answered, or does not count,
any more as soon as one of these says so:

- both: details that are `gone`; it left its list, as in row 8;
- a waiting one: a stored answer; `answered`; details with content that show an answer or a state that is not one that
  waits; the list of approved rules, if it has this version;
- an approved one: a stored stop; `rule-ended`; details with content or a list that show that it is not in force; the
  list of approved rules, if it has a version of the same `rule` with a greater number; after `newer-version`, details
  with content that show that the newer version is approved and in force. A newer version that only waits ends nothing.

For a version that was approved, the end of its time as a waiting rule says nothing about whether it counts. Missing,
being read, unread and old data change nothing. Only details with content and a greater `order` than what was noted last,
which show that it waits or is in force, take it back.

There are three answers: whether a waiting version can still be answered, whether an approved one still counts, and
whether a yes for public projects can still come. Each keeps the number of what was noted last for it alone, so what is
known of one never hides newer data about another.

Known limit: while a save that changes a rule is out, lost or just stored, its waiting version can still be opened and
approved until the list is read again, and neither the tile nor the modal names the save. What is approved is the text that
is shown, and Kiblet takes only one of the two. If the person closes a form that showed a loss, nothing on the screen names
that loss any more; every way into a form opens it again.

Known limit: row 8 calls every other version of the rule in the list "newer". If the list is older than the details, it can
be an older one until the list is read again; no yes and no save is offered there.

Known limit: row 11 of R and F compares what the details say with the projects as they are now. If a public flag changes in the
list together with a detail that is not shown, a line about public projects can appear or go beside "The change is in details
that are not shown here". The new line is there before "Go on".

Known limits: these do not end a waiting version until its own details or its list say so: a refusal `newer-version` for
it, a newer version of the same rule in the list of approved rules, and `gone` for the same version as an approved rule.
More of them: after a stored approval, the version that it replaces counts until the list is read again; Kiblet refuses
an answer to it. If two reads cross, a yes or an end that comes under a lower number than what was noted is not seen
until the next list. If a restored backup of Kiblet brings back what had ended, the tile says "yet" again only after the
rule was opened and read. While P is on its way, lost or being read, it keeps what it said about public projects, also if
the last one became private. "Your agents get it from now on" stays until the new list or details are there (host duty
10). Details from before a result that already show an end do not cut its message; the next list does. If the open
question about public projects ended because no public project was there, and one is public again, row 10a keeps its
sentence until the details are read again.

*Questions and forms.* The same place holds for a question whether it can still be answered. It cannot any more after a
stored answer, `question-answered`, details that are `gone`, or when it left its list. Q asks it in rows 1 to 5, 9 and 10:
if the question is over, the title does not say that it waits, and what a yes means for the agents is left out. The text of
the record and why Kiblet asks stay. A form asks it for the version that it was opened with, in the same rows: if that version
is over, the form leaves out what saving would end or take away. What the person wrote always stays. A save that is
stored counts like an approval: the version that it returns, the message in its three forms ("Messages"), and the question
about public projects. So a saved rule that still needs that yes never says that the agents get it.

A version that does not count any more gets no "yet" either. P and R ask this place in rows 1 to 5, 9 and 10, where the
details do not decide. If the version is over, they leave out what the table below names, P also "waits" in its title, and
R also the approval for public projects. The sentence of the row and the text of the rule stay. R leaves out a
version that waits, in every row, if it is over. The messages of US3-8 leave out what the person can do. In rows 11 and 13 to 15 the
details with content decide, as before; host duty 11 has the host read them again if a list says otherwise.

After `newer-version` the modal is about `next`. It never shows the text of the old version as if it were that of `next`:
while nothing with content was read of `next`, or it is `gone`, the modal has the sentence of its row without a text.
What was read of `next` before may stay, as for every other item.

Tests, by the words, for one project and for all: each way above, for P, R, the tile and the messages; after it
`reading`, `unread` and a missing detail; then newer details that take it back. After `newer-version`: `next` waits, is
approved, is `gone` and is then read again, with old lists and new ones.

What each of them leaves out when no yes, or nothing else, can come any more:

| Modal | Shows | Leaves out |
|---|---|---|
| P | the version alone | the text before it; what else would change: which rules a yes would end or leave, what public projects would lose, that Studio asks about them next; every heading about the time after the yes |
| R | the rule, and who approved it and when | "Yet" in every form: that the project or public projects do not get it yet; the version that waits; "Give it to public projects" |
| U | the text of the rule | what public projects would get |
| Messages | what happened | see "Messages" |

A fact that is true without a yes stays, for example the approval that public projects have, if the version is in force.
Rows 1 to 5 can lead back to a yes, so they are not in this list. Tests, by the words, for one project and for all: P in
rows 6, 7, 8, 12, and in row 11 with a state that is not one that waits, with a version that ends other rules and one
that contradicts a rule that stays; R in rows 6, 8 and 12 with a missing yes for public projects and a version that
waits; U in rows 6, 7, 8 and 12 with a preview that is there, and row 11 with a state that is not in force.

**A lost approval that was stored (US3-4, FR-037).** It counts as done, so U takes the place of the open modal, as after
`stored` (US4-3), if all of these hold when details end the loss:

- the approval was sent on this screen, and the modal of this item is open;
- the details show that this version was approved and is in force;
- it applies to a public project and has no approval for those.

U then has the version of these details, and its start line gets the focus. Somebody else can have approved the rule, so
the first line says who approved it and when, from the details (`answer`), and not "You approved it". `takenAway` is
as it was when the approval was sent. The short message that waits until U closes has the words of a loss that is
settled after closing ("Messages"). In every other case row 7 applies.

For a save the same holds when the check says `stored`: the version and its `answer` come from that result.

Tests: approve, lost, "Read it again", then such details: U opens, no yes was sent by itself, the first line names the
person of the details, the focus is on it, and the rest is announced as after `stored`; `takenAway` with and without a
loss of public projects; closing U shows the short message. The same after closing and opening the item again before the
details come. Row 7 instead: a no; a version with that approval; one that applies to no public project; one that is not
in force; no lost approval; a loss that was there before the screen. For a save: lost, "Check if it was saved",
`stored`.

**Row 8.** The words depend on the case:

| Case | Said |
|---|---|
| P, Q | it no longer waits; after a loss also that Studio cannot tell how it was answered |
| R, U; `view.rules` has another version of the same `rule` | a newer version of this rule counts now; it is in the tab "Approved" |
| R, U; `view.rules` was read and has none | this rule does not count any more |
| R, U; `view.rules` has no items to look at, or was read before the details that say it is gone | this version does not count any more |
| R after a lost stop, if no newer version counts | also that Studio cannot tell if it was this answer that stopped it |
| U after a loss | also that Studio cannot tell if this answer arrived |

Tests: each case, compared by its words.

**Words that depend on the item.** In row 11 a question says "This question has changed", not "This rule has changed". After
"Check if it was saved" the form says that Studio is checking it, and this is announced; until a result with a greater
`order` for this form is there, the action is not offered again. A link kind that Studio does not know is shown as it is.
A message about a question opens the question.

**Row 14.** The three states have words of their own:

| The preview | Said | "Read it again" |
|---|---|---|
| is being read | that | no |
| is `unread` | it could not be read | yes |
| is missing | it is not here yet, without a word about a failure | yes |

After "Give it to public projects" and after "Read it again" a preview without content counts as being read until the
host supplies one with a greater `order`. An old `unread` does not end this. If the preview is already being read at
that moment, that read counts: what comes under its own number ends it, content or `unread` (host duty 1). The same
holds for details. Content that is there already is shown at once. A preview that was there and that the host then takes
away is missing, not `unread`. Tests, for P and U where it can happen: each state; a preview that goes away; one press
on "Give it to public projects" before the host reacts sends one event and shows no failure; the same with an old
`unread`; after an approval without a preview; a read that was under way at the press, and at closing and asking again,
that ends with content and with `unread` under its own number.

**"Read it again".** In every row the modal says after it that the item, or the preview, is being read. This is
announced, also in rows 4 and 5, where the sentence of the result stays. Row 10 becomes row 9. As with the preview,
this lasts until the host supplies details with a greater `order`; an old `unread` does not end it. For P
`studio-rules-open-item` asks for the preview too, so a preview without content counts as being read with it. If this
read fails too, the action comes back, and in rows 4 and 5 the modal then also says that the details could not be read.
Opening an item is not "Read it again": details or a preview that are `unread`
at that moment are shown so until the host says that it reads them, which it does at once (host duty 1). Tests: rows 4,
5, 10 and 14, with the words, the announcement and a second press; row 10 of P with an old `unread` preview.

### What a refusal adds

A result that still decides and is not in a row above adds its sentence to rows 9 to 15 and can only take actions away.
What is offered is what the row offers **and** this table allows. So a refusal never brings back "Approve" when a text
or the preview is missing.

The sentence has two parts. *What happened* may be shown in rows 9 to 15. *What the person can do* is shown only where
the row offers exactly that. Rows 7 and 8 show neither; what row 8 says after a loss is in its own table. The words for
`no-proof` must be true also if new data came and if no password was asked for (host duty 4): the answer did not count,
and nothing was sent to the agents.

| Result | What happened | What the person can do |
|---|---|---|
| `no-proof` | the answer did not count; nothing was sent to the agents | answer again |
| `signed-out`, `something-else`, `not-stored` | nothing was stored | answer again (F: save again) |
| `wait` | nothing was stored; Kiblet needs a break | answer again after this time |
| `newer-version`, `record-changed` | there is a newer version, or the record changed; the answer to the old one was not stored | go on with the new state |
| `replaced-not-in-force` | a rule that this one replaces does not count any more | reject it; write it as a new rule |
| `reach` | it counts in fewer places than the rule it replaces | reject it; change where it counts |
| `separate-yes` | public projects need a yes of their own | approve or save it without the public project |

While `separate-yes` decides, except in row 11, the modal describes only the yes without the public project: no public statement, what
public projects lose by this yes, and that Studio asks about them next. In row 14 it then does not say that the rule
cannot be approved.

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
from its list; a late detail from before a loss. For each result also the words: in rows 9 to 15 nothing that is not
offered there, in rows 7 and 8 nothing of the result; `no-proof` with new data in the same update.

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
| does not, and the new version is for all projects and applies to a public one | public projects lose it, and get the new one only after a separate yes (D14) |
| does not, and the new version is for one public project | only this project gets the new one, after a separate yes. If a lost version is not only for this project: the other public projects lose the old one |
| does not, and it applies to none, or the own flag is `false` or `null` | public projects lose it |

Saving (F) uses the same function and the same sentences, with "by saving". Saving with the statement needs a rule
without links and a version in force for the same project, so usually nothing is lost then. After `separate-yes`,
`carries` is false for the yes without the public project, and the list is made again (FR-015). In row 14 the list and
the sentence are those of the yes when its preview is there, except while `separate-yes` decides in a row other than 11.

`takenAway` of the public-projects modal is true if this list was not empty for the approval or save just before, as it
was when that was sent. A flag that changes later does not change it. The modal then has a sentence at "Private projects
only" or "Not now" (US4-4):

- For all projects: without this yes public projects stay without the rule they lost.
- For one project: this yes gives the rule only to this project; without it the project stays without it. Other public
  projects that lost a rule stay without it either way.

In rows 10a and 11a of a version for all projects the sentence says only that public projects stay without what they
lost, and is left out in row 10a (a). For a version for one project it speaks only of the other public projects that
lost a rule: the one of this rule can be private now and have the new one. A yes that carried the statement
is not followed by this modal, so what the other projects lost is said only before that yes.

Tests, each for "Approve" and for saving where it can happen: with the statement, an ending rule for all projects, one
for another public project and one for the same project (only the last is not lost), and the version in force for the
same project (not lost); without it, all of them. The own flag `false` and `null`, each with a version only for the own
project and with one for all projects. The sentence of each row of the table. `separate-yes` adds what was not lost
before. For U: `takenAway` after an approval and after a save, with and without a loss, and a flag that changes
afterwards. A new version for one public project without the statement: the lost version is for all projects, for
another project, and only for this one. The sentence of `takenAway` for one project and for all, and in rows 10a and
11a. Row 14 with the preview being read and unread names the same losses as row 15, and others after `separate-yes`.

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
| The form or the host finds a problem with a field, also when the form is opened from that message | the first such field; for kinds, the first toggle |
| "Check if it was saved" | start line |
| A kind of work has the focus and the fields are locked | start line |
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

A new rule starts with the first project of the list, normal priority and nothing written. "Write it as a new rule" takes
over the words, the project, the priority, the kinds and the files, but not the source and the links. If a draft of a new rule
has a save without a known result, that draft opens instead. A text of only white space counts as empty; empty lines in
kinds and files are left out.

**Cases of the form.**

- The version that the form was opened with is `gone`, left its list, was answered by somebody else or has a state that does
  not wait and is not in force: the form says so, in the words of row 7, 8 or 12, keeps what was written and offers only
  "Write it as a new rule" and closing. Rows 1 to 6 are read before this. A lost save is checked first.
- Row 13 also applies to the text of a rule that this one goes against or replaces in part: no saving while it is missing.
- In rows 1 to 4 the fields are locked, because a save is out or may have arrived. In all other rows they can be changed.
- Escape while the check for hidden characters is open closes the form, like Escape in the form.
- If the way into a form names another rule than the one whose save has no known result, the form with that save opens: there
  is never a second save beside it.
- A refusal that does not fit a save (`answered`, `question-answered`, `record-changed`) counts as `something-else`.
- If the screen starts with a result of a form and has no draft, the form is empty, and the result decides as usual: after a
  loss only "Check if it was saved" is offered.
- If the sign-in ends while a lost save is checked, the save stays lost.
- A state that Studio does not know is row 12 at once, not a change of row 11.
- If that empty form is for a rule that is there already and the check says `not-stored`, it offers only closing: it does not
  know which version it would belong to. The person opens the rule again. For a new rule it can be written and saved.
- If the screen starts with a save that was refused, no empty form is made for it: the way into the form shows the words of
  the rule as always.
- If a draft of a new rule is kept for its message, "Write it as a new rule" opens that draft, so nothing written is lost.
  The form that was left is not lost either: if it has no message that opens it, it returns as soon as the opened form
  is closed or saved. It says again that its version is over and offers "Write it as a new rule".
- If only the details of another rule say that the version of the form is over, the form waits for its own details, like the
  modal of a waiting rule. Kiblet refuses a save in between, and the form says so.
- If the sign-in ends a second time during the same save or answer, the screen asks to sign in again until `status` is
  `ready`.
- If the screen starts with a refused save of a rule that is in no list, there is no message: there is nothing that it could
  name or open.
- In the cases of row 7, 8 and 12 the form does not say what saving does, also not that the proposal goes away.
- *The first line of F* says what saving does ("You write it, so it counts as soon as you save it.", "Your version is saved
  and approved. The proposal goes away.", "The current version counts until you save this one.") only where "Save and
  approve" is offered, no result of a save stands and no field has a problem. In every other state it says "What is in the
  form is still here.", which is also true when nothing was written; an empty form after a loss keeps its own line.
- *Row 11 of F* shows each field that changed, with its name and its new value, and the text if that changed: of the version
  in force, of the proposal, and of `next` after `newer-version`. "The change is in details that are not shown here" is only
  left for a change that has no field here, such as a source or links. They are not shown in F: a save keeps the source and
  the links that the draft began with. Beside fields that are shown it says "Other details changed too. They are not
  shown here." A new name of the chosen project is said: "The project has another name now."
- A problem that belongs to no field stays until the next save.
- A form that is opened again compares the project with the one that the person chose last, so another choice is never called
  a change of the project.
- *Row 8 of F* for an approved rule has the cases and words of row 8 of R: a newer version counts now; the list was read and
  the rule is not in it; the list could not be read.
- "The form says what is wrong." is only said while a problem is shown. After that: "You can save it again."
- After `separate-yes` the form promises the question about public projects only while the chosen project is public or the
  rule counts for all projects.
- A new rule that is stored from its open form counts as opened by "Add a rule", also if it began with "Write it as a new
  rule": the focus goes there, and nothing that is said of it comes from the other rule.
- A hidden character in the name of the chosen project gets the warning too, not only its mark.
- In rows 1 and 4 F has only the close button and no "Cancel": closing does not stop a save that is out (the operator,
  2027-01-01).
- A form that opens from a waiting or approved rule begins with what the person agreed to there. If newer details come in
  the same moment, row 11 shows them.

Tests: each of these cases.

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

Some places show only a part of a version, such as the text of a rule that a yes ends, or of the version that waits in
"Stop this rule?". If `pieces` finds a hidden character in a field that is not shown there, the warning names the field
and says that the character is in a part that is not shown here. It does not say that a mark shows where. Tests: such a
character in the reason of an ending rule, of a rule that clashes, of one replaced in part, and of the waiting version;
the same in the text, with its mark.

The sentence "… is public now" or "… is private now" (row 11) shows the name of a project, so a hidden character in that
name gives the warning before it, also when the preview itself is not shown (FR-009). Tests, each for P and U: a changed
flag of a project with such a name; for P also while the own project is private.
