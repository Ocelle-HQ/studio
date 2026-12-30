# Data model: The Rules screens

The types are in `packages/studio-rules/src/types.ts`. They describe what the screen shows, not the wire format; #189
may change them. Field names follow Kiblet's owner interface where the meaning is the same. All data is read-only for the
screen.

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
  projects: Project[];         // { id, name, public, kinds: string[] }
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
  answer: { approved: boolean; by: string; at: string } | null;
  publicApproval: { by: string; at: string } | null;
  hiddenCharacters: string[];  // the fields that Kiblet names
}
interface RuleLink { kind: string; rule: string | null; version: string | null; part: string | null }
interface Proposal extends RuleVersion { hasVersionInForce: boolean | null }   // null: not known (FR-004)
```

## Details

```ts
interface Detail { kind: 'proposal' | 'rule' | 'question'; id: string; order: number; content: 'reading' | 'unread' | … }
```

`content` is otherwise one of:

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
touches it except rejecting. An item that is in no list and has no newer detail "no longer waits".

```ts
interface Preview { version: string; order: number; content: 'reading' | 'unread' | PublicVariant[] }
interface PublicVariant {
  projects: string[];          // names; empty: public projects made later
  rule: { text; reason; priority; project; kinds; paths; links; hiddenCharacters };
  sourceLeftOut: boolean;
  leftOut: { link: RuleLink; canAppear: boolean }[];
}
```

A private project is found by its name in `projects` of the view and is listed apart (US4-5).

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
  | { why: 'answered'; answer: { approved: boolean; by: string; at: string } }
  | { why: 'question-answered'; yes: boolean; by: string; at: string }
  | { why: 'newer-version' } | { why: 'record-changed' } | { why: 'rule-ended' }
  | { why: 'replaced-not-in-force' } | { why: 'reach' } | { why: 'separate-yes' }
  | { why: 'wait'; seconds: number } | { why: 'something-else' };
interface FieldProblem { field: string; problem: 'empty' | 'too-long' | 'too-many' | 'character' | 'path' | 'kinds'
  | 'too-long-in-total' | 'nothing-new' | 'something-else' }
```

A `why` or `problem` that the screen does not know is treated as `something-else`. An `is` that it does not know is
treated as `lost`, never as `stored`.

## Order

`order` is one number that the host counts up for every detail, preview and result. It is used as follows:

- A result is new if its `order` is greater than the last one the screen handled for that subject, and greater than the
  greatest `order` in the view at the moment the intent was sent. An older result is ignored.
- After `lost`, a detail counts only if its `order` is greater than that of the loss.
- When the screen appears for the first time, results that are there are taken as they are: `sent` and `proof` are "on
  its way"; `refused`, `lost`, `no-proof` and `fields` give the message of US3-8; `stored` gives none.

## Session (the screen's own state)

```ts
interface Session {
  tab: 'proposals' | 'rules' | 'questions';
  modal: Modal | null;
  shown: Detail | null;         // what the last render showed; actions take their facts from here
  agreed: Detail | null;        // the state the person goes on with; null until the first details are there
  waitingFor: Record<Subject, { action; sentAt: number; about: string }>;   // about: the text for the message
  handled: Record<Subject, number>;
  drafts: Record<string, Draft>;     // by rule, or 'new'
  messages: Message[];          // above the tabs, and the short message
  later: Message[];             // held back while another modal is open or no tabs are shown
  opener: FocusTarget | null;
}
type Modal =
  | { is: 'item'; kind; id; step: 'read' | 'confirm-reject' | 'confirm-stop' }
  | { is: 'public'; version: string; after: 'approve' | 'save' | null; lost: boolean }
  | { is: 'form'; rule: string | null; from: Detail | null; step: 'write' | 'check-characters' };
```

### Which answers a modal offers

The rows are read from top to bottom; the first that is true decides.

| # | State | Shown | Offered |
|---|---|---|---|
| 1 | An answer is on its way or needs a proof | "on its way", or "Studio asks for your password in its own window" | closing |
| 2 | `status` is `signed-out`, or the result is `signed-out` | "Your sign-in to Kiblet has ended"; after an answer: nothing was stored | "Sign in again", closing |
| 3 | `status` is `offline` | Kiblet does not answer | closing |
| 4 | The last answer was lost and no newer detail is there | Studio does not know if it arrived | "Read it again", closing (form: "Check if it was saved") |
| 5 | The details show an answer, or a refusal says "answered" | who, when, how | closing |
| 6 | The item is in no list and has no newer detail | it no longer waits | closing |
| 7 | Details are being read | what the tile holds; the rest is being read | closing |
| 8 | Details could not be read | that | "Read it again", closing |
| 9 | `shown` differs from `agreed` | the new state, and that it changed | "Go on with the new state", closing |
| 10 | The last answer was refused | the sentence for it | the actions of FR-020's table |
| 11 | Unknown `state` of the version | the state as it is | closing |
| 12 | A text that a yes touches is missing | that it cannot be shown | "Reject", closing |
| 13 | The yes needs a preview that is missing or being read | that | "Read it again", "Reject", closing |
| 14 | Otherwise | | all actions |

### The public statement

`carriesStatement` is true for "Approve" when all of these hold (FR-014): the rule is for one project; it is public; the
version in force, if there is one, is for the same project; the preview is there. For saving: the same without the preview,
and the rule has no links. A person who chose "without the public project" (FR-015) makes it false.

### What public projects lose

`publicLoss(version, inForce, ends, carries)` gives a list and is empty when `carries` is true. It has the version in
force and each ending version for which `publicApproval` is set and `appliesToPublicProject` is true (FR-040). The
sentence about a separate yes follows only if the new version applies to a public project (D14).

### Where the focus goes when a modal closes

| Closed by | Focus |
|---|---|
| Escape, the close button, Cancel | what opened it; if it is gone, the next row |
| A result, item still in the tab (same rule or question) | its tile |
| A result, item gone | the tile that took its place, else the last tile, else the selected tab |
| Saving a new rule | "Add a rule" |

## Drafts

```ts
interface Draft { text; reason; priority; project: string | null; kinds: string[]; paths: string[];
  source: string | null; links: RuleLink[]; seenVersion: string | null; withoutStatement: boolean; charactersSeen: boolean }
```

A draft is made when the form opens. It is dropped when the save is stored, or when the person closes the form and no
result is awaited. While a save has no known result, every way into a form opens that form again. Any edit sets
`charactersSeen` to false.

## Hidden characters

`pieces(text): Piece[]`, where joining all `piece.text` gives the text again (property test over random texts).

| Piece | When | Shown | Warning |
|---|---|---|---|
| `plain` | everything else, one or two spaces, line feeds, ordinary emoji sequences, one unusual space alone | as it is | no |
| `hidden` | joiners, selectors, direction and tag characters, control characters (carriage return only without a line feed after it), line and paragraph separators, blank signs, an unusual space next to another space | the character, then a mark with its name | yes |
| `spaces` | three or more ordinary spaces in a row | the spaces, then a mark "5 spaces" | no |
| `tabs` | one or more tabs | the tabs, then a mark "tab" or "3 tabs" | no |

A mixed row of three or more ordinary spaces and tabs gives one `spaces` or `tabs` piece per kind. A hidden character
without a name of its own is named by its number, "character U+2063". The warning for a field appears if `pieces` finds a
hidden one or Kiblet names the field; if only Kiblet does, the words say that Studio could not mark the place (US2-6).
