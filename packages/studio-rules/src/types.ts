// The types of the Rules screens (specs/030 data-model.md): what the host supplies, what the screen sends, and the
// screen's own state. They describe what is shown, not the wire format. All data is read-only for the screen.

// The view: everything the host supplies.

/** The state of the whole screen. */
export type RulesStatus = 'loading' | 'ready' | 'error' | 'offline' | 'signed-out';

export interface RulesView {
  /** The host's time, ISO. */
  now: string;
  /** The host's time zone, an IANA name. */
  timeZone: string;
  /** Kiblet's address, shown when it does not answer. */
  address: string;
  projects: Project[];
  proposals: List<Proposal>;
  /** Approved rules, each with its version in force. */
  rules: List<RuleVersion>;
  questions: List<QuestionSummary>;
  /** What was read after an item was opened. */
  details: Detail[];
  /** Public previews, by version. */
  previews: Preview[];
  /** The newest result for each subject. */
  results: Result[];
}

export type List<T> =
  /** Never read yet. */
  | { state: 'reading' }
  /** Read; also while it is read again. */
  | { state: 'read'; items: T[] }
  /** Reading it again did not work. */
  | { state: 'out-of-date'; items: T[] }
  /** It could not be read. */
  | { state: 'unread' };

export interface Project {
  id: string;
  name: string;
  public: boolean;
  kinds: string[];
}

export interface QuestionSummary {
  id: string;
  number: number;
  title: string;
  file: string;
  /** The fields that Kiblet names. */
  hiddenCharacters: string[];
}

// Rules.

export interface RuleVersion {
  id: string;
  rule: string;
  number: number;
  /** `waiting`, `in-force` and others; a value that the screen does not know is shown as it is and offers no answer. */
  state: string;
  text: string;
  reason: string;
  /** `P0` is high; a value other than P0 and P2 is shown as it is. */
  priority: string;
  /** null: all projects. */
  project: { id: string; name: string; public: boolean } | null;
  appliesToPublicProject: boolean;
  kinds: string[];
  paths: string[];
  source: string | null;
  links: RuleLink[];
  proposedBy: { name: string; agent: boolean };
  proposedAt: string;
  /** An approved rule always has one. */
  answer: Answer | null;
  publicApproval: { by: string; at: string } | null;
  /** The fields that Kiblet names. */
  hiddenCharacters: string[];
}

export interface Answer {
  yes: boolean;
  by: string;
  at: string;
}

export interface RuleLink {
  kind: string;
  rule: string | null;
  version: string | null;
  part: string | null;
}

export interface Proposal extends RuleVersion {
  /** null: not known. */
  hasVersionInForce: boolean | null;
}

// Details.

/** `gone`: it was read, and the item is not there any more. */
type Read<T> = 'reading' | 'unread' | 'gone' | T;

export type Detail =
  | { kind: 'proposal'; id: string; order: number; content: Read<ProposalDetail> }
  | { kind: 'rule'; id: string; order: number; content: Read<RuleDetail> }
  | { kind: 'question'; id: string; order: number; content: Read<QuestionDetail> };

/** `other: null` and `version: null` mean that the host has no text for it. */
export interface ProposalDetail {
  version: RuleVersion;
  /** The version in force of the same rule. */
  inForce: RuleVersion | null;
  /** Versions of other rules that a yes ends. */
  ends: Ending[];
  clashes: { link: RuleLink; other: RuleVersion | null }[];
  /** Replaces only this part. */
  partly: { part: string; other: RuleVersion | null }[];
}

export interface Ending {
  id: string;
  version: RuleVersion | null;
  waiting: Waiting | null;
}

export interface Waiting {
  id: string;
  version: RuleVersion | null;
}

export interface RuleDetail {
  version: RuleVersion;
  waiting: Waiting | null;
}

export interface QuestionDetail {
  id: string;
  /** The identifier of this state of the record. */
  seen: string;
  number: number;
  title: string;
  file: string;
  revision: string;
  decisions: number[];
  reasons: { decision: number | null; words: string; sentence: string | null }[];
  since: string;
  text: string;
  earlierText: string | null;
  hiddenCharacters: string[];
}

export interface Preview {
  version: string;
  order: number;
  content: 'reading' | 'unread' | PublicVariant[];
}

export interface PublicVariant {
  /** Empty: public projects made later. */
  projects: { id: string; name: string }[];
  rule: Pick<RuleVersion, 'text' | 'reason' | 'priority' | 'project' | 'kinds' | 'paths' | 'links' | 'hiddenCharacters'>;
  sourceLeftOut: boolean;
  leftOut: { link: RuleLink; canAppear: boolean }[];
}

// Results.

export type ItemKind = 'proposal' | 'rule' | 'question';

export type Subject = { kind: ItemKind; id: string } | { kind: 'form'; rule: string | null };

export interface Result {
  subject: Subject;
  action: 'approve' | 'reject' | 'stop' | 'give-to-public' | 'answer' | 'save';
  order: number;
  outcome: Outcome;
}

/** An `is` that the screen does not know is treated as `lost`, never as `stored`. */
export type Outcome =
  /** The host goes on; also after the proof was given. */
  | { is: 'sent' }
  /** The host asks for the password in its own window. */
  | { is: 'proof' }
  /** Nothing was sent to the agents. */
  | { is: 'no-proof' }
  | { is: 'refused'; refusal: Refusal }
  /** Only for `save`. */
  | { is: 'fields'; problems: FieldProblem[] }
  | { is: 'lost' }
  /** null for a question. */
  | { is: 'stored'; version: RuleVersion | null }
  /** Only after "Check if it was saved". */
  | { is: 'not-stored' }
  /** The check itself did not work. */
  | { is: 'not-checked' }
  /** Nothing was stored. */
  | { is: 'signed-out' };

/** A `why` that the screen does not know is treated as `something-else`. */
export type Refusal =
  | { why: 'answered'; answer: Answer }
  | { why: 'question-answered'; yes: boolean; by: string; at: string }
  /** `next` is the version to look at now. */
  | { why: 'newer-version'; next: { kind: 'proposal' | 'rule'; id: string } }
  | { why: 'record-changed' }
  | { why: 'rule-ended' }
  | { why: 'replaced-not-in-force' }
  | { why: 'reach' }
  | { why: 'separate-yes' }
  | { why: 'wait'; seconds: number }
  | { why: 'something-else' };

/** A `problem` that the screen does not know is treated as `something-else`. */
export interface FieldProblem {
  field: string;
  problem:
    | 'empty'
    | 'too-long'
    | 'too-many'
    | 'character'
    | 'path'
    | 'kinds'
    | 'too-long-in-total'
    | 'nothing-new'
    | 'something-else';
}

// The intents (contracts/intents.md): the exact `detail` of each event that the screen sends.

export interface OpenItemDetail {
  kind: ItemKind;
  id: string;
}

/** The `order` of the details and of the public preview that were on the screen. */
export interface ShownOrder {
  detail: number | null;
  preview: number | null;
}

export interface RuleApproveDetail {
  version: string;
  publicStatement: boolean;
  shown: ShownOrder;
}

export interface RuleVersionDetail {
  version: string;
}

export interface RuleGiveToPublicDetail {
  version: string;
  shown: ShownOrder;
}

export interface QuestionAnswerDetail {
  question: string;
  seen: string;
  yes: boolean;
}

/** The complete rule. `project: null`: all projects. */
export interface RuleContent {
  text: string;
  reason: string;
  priority: string;
  project: string | null;
  kinds: string[];
  paths: string[];
  source: string | null;
  links: RuleLink[];
}

/** `rule: null`: a new rule. `seenVersion: null`: no version was in force on the screen. */
export interface RuleSaveDetail {
  rule: string | null;
  seenVersion: string | null;
  content: RuleContent;
  publicStatement: boolean;
  shown: ShownOrder;
}

export interface RuleCheckSaveDetail {
  rule: string | null;
}

export type NoDetail = Record<string, never>;

/** Every event of `studio-rules-screen` with its `detail`. */
export interface RulesIntents {
  'studio-rules-open-item': OpenItemDetail;
  'studio-rule-approve': RuleApproveDetail;
  'studio-rule-reject': RuleVersionDetail;
  'studio-rule-stop': RuleVersionDetail;
  'studio-rule-read-public-preview': RuleVersionDetail;
  'studio-rule-give-to-public': RuleGiveToPublicDetail;
  'studio-question-answer': QuestionAnswerDetail;
  'studio-rule-save': RuleSaveDetail;
  'studio-rule-check-save': RuleCheckSaveDetail;
  'studio-rules-retry': NoDetail;
  'studio-rules-check-address': NoDetail;
  'studio-rules-sign-in': NoDetail;
}

/** One intent: the name of the event with its `detail`. */
export type RulesIntent = { [Name in keyof RulesIntents]: { name: Name; detail: RulesIntents[Name] } }[keyof RulesIntents];

// The session: the screen's own state. It is not part of the package's entry.

/** A subject as the key of a record. */
export type SubjectKey = string;

export interface Session {
  tab: 'proposals' | 'rules' | 'questions';
  modal: Modal | null;
  /** What the last render showed; actions take their facts from here. */
  shown: Snapshot | null;
  /** The state the person goes on with; null until the first details are there. */
  agreed: Snapshot | null;
  /** Settled results that still decide. */
  standing: Record<SubjectKey, Sent & { result: Result }>;
  waitingFor: Record<SubjectKey, Sent>;
  /** The `order` of the last result that was handled. */
  handled: Record<SubjectKey, number>;
  /** By rule, or `new`. */
  drafts: Record<string, Draft>;
  /** Above the tabs, and the short message. */
  messages: Message[];
  /** Held back while another modal is open or no tabs are shown. */
  later: Message[];
  /** The messages that were there at the person's last action, by the `order` of their result. */
  there: number[];
  opener: FocusTarget | null;
}

export interface Sent {
  action: Result['action'];
  sentAt: number;
  /** The text for the message. */
  about: string;
  /** `agreed` when it was sent; null if the screen appeared later. */
  state: Snapshot | null;
  /** `status` was `signed-out` at some time since then. */
  signedOut: boolean;
}

/** A preview as the screen holds it. `missing`: it was there and went away; its number still counts. */
export type ShownPreview = Omit<Preview, 'content'> & { content: Preview['content'] | 'missing' };

export interface Snapshot {
  /** Item: its details. Form: those it started from; null for a new rule. */
  detail: Detail | null;
  /** Item: if the yes needs it. Public-projects modal: always. */
  preview: ShownPreview | null;
  /** Form only: the chosen project. */
  project: Project | null;
  /** The public flag of each project in the preview and of the rule's own project, by id; null: not in `view.projects`. */
  publicNow: Record<string, boolean | null>;
}

export type Modal =
  | { is: 'item'; kind: ItemKind; id: string; rule: string | null; step: 'read' | 'confirm-reject' | 'confirm-stop' }
  | { is: 'public'; version: string; after: 'approve' | 'save' | null; takenAway: boolean; answer: Answer | null }
  | { is: 'form'; rule: string | null; step: 'write' | 'check-characters' };

/** What is known now of the rule of a message, and what may still be said of it (data-model.md, "What the newest data allow"). */
export interface Known {
  detail: Detail | null;
  version: RuleVersion | null;
  /** Public projects have their yes. */
  isGiven: boolean;
  /** Whether an answer can still come; whether the yes for public projects can; whether the version is known to count. */
  can: { answer: boolean; publicYes: boolean; count: boolean };
}

/** A message about a result that arrived while its modal was closed, or about one that was stored. */
export interface Message {
  /** Who approved it, if a lost approval turned out to be stored: it can have been somebody else. */
  answer?: Answer;
  subject: Subject;
  /** What opens from it. After `newer-version` this is the version to look at now. */
  opens: Subject;
  about: string;
  result: Result;
  known?: Known;
  /** It says something else than when it appeared: it is not announced again. */
  isOld?: boolean;
}

/** Where the focus goes (data-model.md, the two focus tables). */
export type FocusTarget =
  | { is: 'start-line' }
  | { is: 'selected-tab' }
  | { is: 'add-rule' }
  | { is: 'tile'; subject: Subject }
  | { is: 'message'; subject: Subject }
  | { is: 'action'; action: string }
  | { is: 'field'; field: string }
  | { is: 'kind'; kind: string };

export interface Draft {
  text: string;
  reason: string;
  priority: string;
  project: string | null;
  kinds: string[];
  paths: string[];
  source: string | null;
  links: RuleLink[];
  seenVersion: string | null;
  withoutStatement: boolean;
  charactersSeen: boolean;
  /** The fields the person has changed. */
  edited: string[];
}
