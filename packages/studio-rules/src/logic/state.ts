// The state of the screen and the words for it (specs/030 data-model.md "Session"): the types of the step function, and
// what is read from one session without changing it. No browser is needed.
//
// What was on the screen is in the session: its `shown`, `status` and `lists` change only with a `data` event, before the
// next render. So a press in the same moment as a change is judged, and sends its facts, as the person saw them.
import type {
  Detail,
  FieldProblem,
  FocusTarget,
  ItemKind,
  ProposalDetail,
  QuestionDetail,
  Refusal,
  Result,
  RuleDetail,
  RulesIntent,
  RulesStatus,
  RulesView,
  RuleVersion,
  Sent,
  Session,
  Snapshot,
  Subject,
} from '../types.ts';
import type { Item } from './differences.ts';
import type { FormEvent } from './form.ts';

/** What the host supplies. */
export interface ScreenData {
  status: RulesStatus;
  view: RulesView | null;
}

/** What a person can press. Tiles, tabs and closing are events of their own. */
export type Action =
  | 'approve'
  /** "Approve without the public project". */
  | 'approve-without'
  | 'reject'
  | 'confirm-reject'
  | 'stop'
  | 'confirm-stop'
  /** "Give it to public projects" in an approved rule: asks what they would get. */
  | 'ask-public'
  /** The same words in the public-projects modal: the yes. */
  | 'give-to-public'
  /** "Write it as a new rule". It is offered like an answer; the event `open-form` does it. */
  | 'write-new'
  | 'answer-yes'
  | 'answer-no'
  | 'save'
  /** "Save it anyway", after the check for hidden characters. */
  | 'save-anyway'
  /** "Save without the public project". */
  | 'save-without'
  | 'check-save'
  | 'back'
  | 'go-on'
  | 'read-again'
  | 'retry'
  | 'check-address'
  | 'sign-in'
  | 'see-rules'
  | 'open-message'
  | 'close-message';

export type SessionEvent =
  /** `status` or `view` has a new value. `focused`: the tile that has the focus, or gets it when the dialog has closed. */
  | { is: 'data'; focused?: Item | null }
  | { is: 'choose-tab'; tab: Session['tab'] }
  | { is: 'open-item'; kind: ItemKind; id: string }
  /** `message`: the number of the result whose message is closed or opened. */
  | { is: 'press'; action: Action; message?: number }
  /** Escape or the close button of the modal, "Cancel", "Private projects only" and "Not now". */
  | { is: 'close' }
  | FormEvent;

export interface OfRule extends Item {
  rule: string | null;
}

export interface Tile extends OfRule {
  text: string;
}

/** An answer with what is needed to follow it. */
export interface Followed extends Sent {
  /** The last word about it; null as long as the host said nothing. */
  result: Result | null;
  rule: string | null;
  /** Whether public projects lost a version with it (FR-040). */
  takenAway: boolean;
  /** For an answer to a question: whether it was a yes. Undefined if it was not sent here. */
  yes?: boolean;
}

/** What belongs to a draft and to nothing that is saved. */
export interface OfForm {
  /** The item that the change started from, or the newer version that a refusal named. Null for a new rule, and if it is not known. */
  base: Item | null;
  /** What is wrong with the fields. */
  problems: FieldProblem[];
  /** "Check if it was saved" was pressed, and there is no result yet. */
  isChecking: boolean;
  /** What the person went on with when the form was saved, or left for another one. */
  agreed: Snapshot | null;
}

/** A settled result that still decides. */
export interface Standing extends Followed {
  result: Result;
  signedInAgain: boolean;
  /** The open modal has shown it. */
  isShown: boolean;
  /** Its modal was closed, but what was read before it is old: it counts as being read again. */
  isOver: boolean;
}

/** One thing that stays known of a version, and the number of what said so last (data-model.md). */
export interface Known {
  /** `proposal`: it can still be answered. `rule`: it counts. `public`: a yes for public projects can still come to it. */
  isOpen: boolean;
  order: number;
}

/** The session with what the function needs from one step to the next. */
export interface ScreenSession extends Session {
  /** The status that is on the screen; null before the first data. */
  status: RulesStatus | null;
  waitingFor: Record<string, Followed>;
  standing: Record<string, Standing>;
  /** By the subject of a form; there is one for each draft. */
  forms: Record<string, OfForm>;
  /** Whether there was a `view` already: results that come with the first one were there before the screen. */
  isStarted: boolean;
  /** The tiles of the chosen tab, in the order on the page. */
  tiles: Tile[];
  /** The tiles when the tile of the open item was last among them. */
  around: Tile[];
  /** Each item that was in a list: null while it is there, else the number of its newest details when it left. */
  lists: Record<string, number | null>;
  /** The items that were gone after a loss, with the answer that was lost: nobody can tell what came of it. */
  unsure: Record<string, Sent['action']>;
  /** What was read of each version, by `proposal:`, `rule:` or `public:` and its id; what is not there is open. */
  known: Record<string, Known>;
  /** The approved versions that details showed, by id. */
  readRules: Record<string, RuleVersion>;
  /** By approved version: the newer one that a refusal named, until that counts; null after it. */
  next: Record<string, { id: string | null; order: number }>;
  /** The list of approved rules that was noted there last. */
  noted: RulesView['rules'] | null;
  /** What the person asked to read again counts as being read until its number is greater than this one. */
  awaited: { detail: number | null; preview: number | null };
  /** The rule that the open modal is about, as its tile has it; the public-projects modal can stand for a waiting one. */
  from: OfRule | null;
  /** The version of the public-projects modal, for as long as it has no details. */
  given: RuleVersion | null;
  /** The newest content that the open modal showed, for showing only: no answer may read it. */
  last: ProposalDetail | RuleDetail | QuestionDetail | null;
}

export interface Step {
  session: ScreenSession;
  intent: RulesIntent | null;
  /** Where the focus goes when the control that has it goes away, or when the modal closes. */
  focus: FocusTarget | null;
}

export const START_LINE: FocusTarget = { is: 'start-line' };
export const SELECTED_TAB: FocusTarget = { is: 'selected-tab' };

export const NOTHING_AWAITED: ScreenSession['awaited'] = { detail: null, preview: null };

export function createSession(): ScreenSession {
  return {
    tab: 'proposals',
    modal: null,
    shown: null,
    agreed: null,
    standing: {},
    waitingFor: {},
    handled: {},
    drafts: {},
    messages: [],
    later: [],
    opener: null,
    status: null,
    forms: {},
    isStarted: false,
    tiles: [],
    around: [],
    lists: {},
    unsure: {},
    known: {},
    readRules: {},
    next: {},
    noted: null,
    awaited: NOTHING_AWAITED,
    from: null,
    given: null,
    there: [],
    last: null,
  };
}

export const keyOf = (subject: Subject): string => (subject.kind === 'form' ? `form:${subject.rule ?? ''}` : `${subject.kind}:${subject.id}`);

export function without<T>(record: Record<string, T>, key: string): Record<string, T> {
  return Object.fromEntries(Object.entries(record).filter(([each]) => each !== key));
}

/** Items with high priority first; everything else keeps its place in the data (FR-003). */
export function inOrder<T extends { priority: string }>(items: readonly T[]): T[] {
  return [...items.filter(({ priority }) => priority === 'P0'), ...items.filter(({ priority }) => priority !== 'P0')];
}

export function tilesOf(tab: Session['tab'], view: RulesView | null): Tile[] {
  if (view === null) return [];
  if (tab === 'questions') return 'items' in view.questions ? view.questions.items.map(({ id, title }) => ({ kind: 'question', id, rule: null, text: title })) : [];
  const list = view[tab];
  const kind = tab === 'rules' ? 'rule' : 'proposal';
  return 'items' in list ? inOrder(list.items).map(({ id, rule, text }) => ({ kind, id, rule, text })) : [];
}

/** What the open modal is about; null for none and for a form. The public-projects modal is about an approved rule. */
export function openItem({ modal }: Pick<ScreenSession, 'modal'>): Item | null {
  if (modal?.is === 'item') return modal;
  return modal?.is === 'public' ? { kind: 'rule', id: modal.version } : null;
}

/** The subject of the answers in the open modal: its item, or the form. */
export const openSubject = ({ modal }: Pick<ScreenSession, 'modal'>): Subject | null => (modal?.is === 'form' ? { kind: 'form', rule: modal.rule } : openItem({ modal }));

/** The result that stands for the open item or form. */
export function standingOf(session: Pick<ScreenSession, 'modal' | 'standing'>): Standing | null {
  const subject = openSubject(session);
  return subject === null ? null : (session.standing[keyOf(subject)] ?? null);
}

/** The tabs and the messages are on the screen, with no modal before them. */
export const hasTabs = ({ modal, status }: ScreenSession): boolean => modal === null && status === 'ready';

/** The refusal of a result, by what the screen does with it: a reason that it does not know, or that does not fit, is the general one. */
export function refusalOf({ outcome, subject }: Result): Refusal | null {
  if (outcome.is !== 'refused') return null;
  const { refusal } = outcome;
  const fits = subject.kind === 'form' ? !NOT_A_SAVE.has(refusal.why) : subject.kind !== 'question' || OF_QUESTION.has(refusal.why);
  return KNOWN_REFUSALS.has(refusal.why) && fits ? refusal : { why: 'something-else' };
}

const KNOWN_REFUSALS: ReadonlySet<Refusal['why']> = new Set([
  'answered', 'question-answered', 'newer-version', 'record-changed', 'rule-ended', 'replaced-not-in-force', 'reach', 'separate-yes', 'wait',
]);
const NOT_A_SAVE: ReadonlySet<Refusal['why']> = new Set(['answered', 'question-answered', 'record-changed']);
const OF_QUESTION: ReadonlySet<Refusal['why']> = new Set(['question-answered', 'record-changed', 'wait']);

/** Whether nobody knows if the answer arrived. Everything that the screen does not know counts as that. */
export const isLost = ({ outcome, subject }: Result): boolean => !(outcome.is === 'fields' && subject.kind === 'form') && !['sent', 'proof', 'no-proof', 'refused', 'stored', 'not-stored', 'signed-out'].includes(outcome.is);

export const NEW_STATE = new Set<Refusal['why'] | undefined>(['newer-version', 'record-changed']);

/** The refusals that "Go on with the new state" ends: the person has read what it is about. */
const UNTIL_GOING_ON = new Set<Refusal['why'] | undefined>([...NEW_STATE, 'replaced-not-in-force', 'reach', 'separate-yes']);

/** The result that "Go on with the new state" ends, of the open modal; null: what stands stays. */
export function endedByGoingOn(session: Pick<ScreenSession, 'modal' | 'standing'>): Standing | null {
  const standing = standingOf(session);
  return standing !== null && UNTIL_GOING_ON.has(refusalOf(standing.result)?.why) ? standing : null;
}

/** The greatest number that is known. */
export const highest = (view: RulesView | null): number =>
  view === null ? -Infinity : Math.max(-Infinity, ...[...view.details, ...view.previews, ...view.results].map(({ order }) => order));

/** The details are there: read, or read and gone. */
export const isThere = (detail: Detail | null): detail is Detail => detail !== null && detail.content !== 'reading' && detail.content !== 'unread';

/** The version that a refusal names; null for every other result. */
export function nextOf(result: Result): Item | null {
  const refusal = refusalOf(result);
  return refusal?.why === 'newer-version' ? { kind: refusal.next.kind, id: refusal.next.id } : null;
}

/** What opens for an item: while the refusal of a newer version decides, that version. */
export function targetOf(standing: ScreenSession['standing'], item: Item): { key: string; item: Item } {
  const own = keyOf(item);
  const moved = Object.values(standing).find(({ result, isOver }) => !isOver && refusalOf(result)?.why === 'newer-version' && keyOf(result.subject) === own);
  const next = moved === undefined ? null : nextOf(moved.result);
  return next === null ? { key: own, item } : { key: keyOf(next), item: next };
}

/** Whether the tile of this item says that its last answer did not count (US3-8). */
export function isNotAnswered({ standing }: ScreenSession, item: Item): boolean {
  const { key } = targetOf(standing, item);
  const own = standing[key];
  return own !== undefined && !own.isOver && own.result.outcome.is !== 'stored';
}
