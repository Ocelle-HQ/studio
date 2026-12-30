// The behaviour of the screen as one pure function (specs/030 plan D2, data-model.md "Session"): `step` takes the state,
// an event and the data, and gives the next state, at most one intent and where the focus goes. The rules that protect a
// yes are here. No browser is needed.
//
// What was on the screen is in the session: its `shown`, `status` and `left` change only with a `data` event, before the
// next render. So a press in the same moment as a change is judged, and sends its facts, as the person saw them.
import type {
  Answer,
  FocusTarget,
  ItemKind,
  Message,
  ProposalDetail,
  Result,
  RulesIntent,
  RulesStatus,
  RulesView,
  Sent,
  Session,
  Snapshot,
  Subject,
} from '../types.ts';
import { goOn, hasContent, proposalContent, sameItem, snapshotOf, takeOver } from './differences.ts';
import type { Item } from './differences.ts';
import { asNow, carriesStatement, wantsStatement } from './publicreach.ts';

/** What the host supplies. */
export interface ScreenData {
  status: RulesStatus;
  view: RulesView | null;
}

/** What a person can press. Tiles, tabs and closing are events of their own. */
export type Action =
  | 'approve'
  | 'reject'
  | 'confirm-reject'
  | 'back'
  | 'go-on'
  | 'read-again'
  | 'retry'
  | 'check-address'
  | 'sign-in'
  | 'see-rules'
  | 'close-message';

export type SessionEvent =
  /** `status` or `view` has a new value. `focused`: the tile that has the focus, or gets it when the dialog has closed. */
  | { is: 'data'; focused?: Item | null }
  | { is: 'choose-tab'; tab: Session['tab'] }
  | { is: 'open-item'; kind: ItemKind; id: string }
  /** `message`: the number of the result whose message is closed. */
  | { is: 'press'; action: Action; message?: number }
  /** Escape or the close button of the modal. */
  | { is: 'close' };

interface Tile extends Item {
  rule: string | null;
  text: string;
}

/** The session with what the function needs from one step to the next. */
export interface ScreenSession extends Session {
  /** The status that is on the screen; null before the first data. */
  status: RulesStatus | null;
  standing: Record<string, Sent & { result: Result; signedInAgain?: boolean }>;
  /** The tiles of the chosen tab, in the order on the page. */
  tiles: Tile[];
  /** The tiles when the tile of the open item was last among them. */
  around: Tile[];
  /** The number of the details that were shown when the open item left its list; null while it is in the list. */
  left: number | null;
  /** The messages, by the number of their result, that were on the screen when the person last did something. */
  there: number[];
  /** The newest content that the open modal showed, for showing only: no answer may read it. */
  last: ProposalDetail | null;
}

export interface Step {
  session: ScreenSession;
  intent: RulesIntent | null;
  /** Where the focus goes when the control that has it goes away, or when the modal closes. */
  focus: FocusTarget | null;
}

/** What the open modal shows and offers: the row of the table in data-model.md. Closing is always offered. */
export interface Offer {
  row: number;
  actions: Action[];
}

const START_LINE: FocusTarget = { is: 'start-line' };
const SELECTED_TAB: FocusTarget = { is: 'selected-tab' };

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
    tiles: [],
    around: [],
    left: null,
    there: [],
    last: null,
  };
}

const keyOf = (subject: Subject): string => (subject.kind === 'form' ? `form:${subject.rule ?? ''}` : `${subject.kind}:${subject.id}`);

function without<T>(record: Record<string, T>, key: string): Record<string, T> {
  return Object.fromEntries(Object.entries(record).filter(([each]) => each !== key));
}

/** Items with high priority first; everything else keeps its place in the data (FR-003). */
export function inOrder<T extends { priority: string }>(items: readonly T[]): T[] {
  return [...items.filter(({ priority }) => priority === 'P0'), ...items.filter(({ priority }) => priority !== 'P0')];
}

function tilesOf(tab: Session['tab'], view: RulesView | null): Tile[] {
  if (view === null) return [];
  if (tab === 'questions') return 'items' in view.questions ? view.questions.items.map(({ id, title }) => ({ kind: 'question', id, rule: null, text: title })) : [];
  const list = view[tab];
  const kind = tab === 'rules' ? 'rule' : 'proposal';
  return 'items' in list ? inOrder(list.items).map(({ id, rule, text }) => ({ kind, id, rule, text })) : [];
}

function openItem(session: ScreenSession): (Item & { rule: string | null }) | null {
  return session.modal?.is === 'item' ? session.modal : null;
}

// ---- what the modal offers ----

/** A text of another rule that a yes touches and that the host does not have. */
function textMissing({ ends, clashes, partly }: ProposalDetail): boolean {
  return (
    ends.some((ending) => ending.version === null || (ending.waiting !== null && ending.waiting.version === null)) ||
    [...clashes, ...partly].some(({ other }) => other === null)
  );
}

/** The row of a settled result that still decides. */
function standingRow({ outcome }: Result): number {
  if (outcome.is === 'refused') {
    const { why } = outcome.refusal;
    if (why === 'newer-version' || why === 'record-changed') return 5;
    if (why === 'rule-ended') return 6;
    if (why === 'answered' || why === 'question-answered') return 7;
  }
  return outcome.is === 'stored' ? 8 : 4;
}

/** The first row that is true for the open modal; null if no modal is open. */
export function offers(session: ScreenSession): Offer | null {
  const { modal, shown, agreed } = session;
  if (modal?.is !== 'item') return null;
  const key = keyOf(modal);
  if (key in session.waitingFor) return { row: 1, actions: [] };
  const standing = session.standing[key];
  const signedOut = standing?.result.outcome.is === 'signed-out';
  if (session.status === 'signed-out' || (signedOut && standing?.signedInAgain !== true)) return { row: 2, actions: ['sign-in'] };
  if (session.status !== 'ready') return { row: 3, actions: [] };
  // Phase 4 gives these results their sentences and actions; until then none of them leaves an answer open.
  if (standing !== undefined && !signedOut) return { row: standingRow(standing.result), actions: [] };

  const detail = shown?.detail ?? null;
  const content = proposalContent(shown);
  const answer: Answer | null = content?.version.answer ?? null;
  if (answer !== null) return { row: 7, actions: [] };
  if (detail?.content === 'gone' || (session.left !== null && (detail?.order ?? -Infinity) <= session.left)) return { row: 8, actions: [] };
  if (detail === null || detail.content === 'reading') return { row: 9, actions: [] };
  if (shown === null || content === null) return { row: 10, actions: ['read-again'] };
  if (agreed === null || !sameItem(shown, agreed)) return { row: 11, actions: ['go-on'] };
  if (content.version.state !== 'waiting') return { row: 12, actions: [] };
  if (modal.step === 'confirm-reject') return { row: 15, actions: ['confirm-reject', 'back'] };
  if (textMissing(content)) return { row: 13, actions: ['reject'] };
  if (wantsStatement(asNow(content.version, session), content.inForce) && !hasContent(shown.preview)) {
    return { row: 14, actions: shown.preview?.content === 'reading' ? ['reject'] : ['read-again', 'reject'] };
  }
  return { row: 15, actions: ['approve', 'reject'] };
}

// ---- new data ----

const highest = (view: RulesView | null): number =>
  view === null ? -Infinity : Math.max(-Infinity, ...[...view.details, ...view.previews, ...view.results].map(({ order }) => order));

/** The text of an item that was not answered here: what the open modal shows, else the tile, also one that is gone now. */
function textOf(session: ScreenSession, { kind, id }: Item, view: RulesView): string {
  const isOpen = session.modal?.is === 'item' && keyOf(session.modal) === keyOf({ kind, id });
  const is = (tile: Tile): boolean => tile.kind === kind && tile.id === id;
  const tab = kind === 'proposal' ? 'proposals' : kind === 'rule' ? 'rules' : 'questions';
  const tile = [...session.tiles, ...session.around, ...tilesOf(tab, view)].find(is);
  const detail = view.details.find((each) => each.kind === kind && each.id === id) ?? null;
  return (isOpen ? session.last?.version.text : undefined) ?? tile?.text ?? proposalContent({ detail, preview: null, project: null, publicNow: {} })?.version.text ?? '';
}

function takeResult(session: ScreenSession, result: Result, view: RulesView): ScreenSession {
  const key = keyOf(result.subject);
  const waiting = session.waitingFor[key];
  if (result.order <= Math.max(session.handled[key] ?? -Infinity, waiting?.sentAt ?? -Infinity)) return session;
  // A result that nobody waits for here was there before the screen: it is taken as it is.
  const known = waiting ?? session.standing[key];
  const sent: Sent = known ?? { action: result.action, sentAt: -Infinity, about: result.subject.kind === 'form' ? '' : textOf(session, result.subject, view), state: null, signedOut: true };
  const next: ScreenSession = {
    ...session,
    handled: { ...session.handled, [key]: result.order },
    waitingFor: without(session.waitingFor, key),
    standing: without(session.standing, key),
  };
  const { is } = result.outcome;
  if (is === 'sent' || is === 'proof') return { ...next, waitingFor: { ...next.waitingFor, [key]: sent } };
  // A stored answer still decides: a tile that is not gone yet must not offer a second yes.
  next.standing = { ...next.standing, [key]: { ...sent, result } };
  if (is !== 'stored') return next;
  const item = openItem(session);
  const isOpen = item !== null && keyOf(item) === key;
  if (known === undefined && !isOpen) return next;
  const message: Message = { subject: result.subject, about: sent.about, result };
  return { ...next, modal: isOpen ? null : next.modal, later: [...next.later, message] };
}

/**
 * The rule for messages: a new one waits in `later` until the tabs are on the screen, with no modal before them. Then it
 * takes the place of those that were there when the person last did something, and stands beside the others: they may not
 * have been seen or heard yet. Each answer needs such an action, so messages do not pile up.
 */
function present(session: ScreenSession): ScreenSession {
  if (!hasTabs(session) || session.later.length === 0) return session;
  const kept = session.messages.filter(({ result }) => !session.there.includes(result.order));
  return { ...session, messages: [...kept, ...session.later], later: [] };
}

/** The tabs and the messages are on the screen, with no modal before them. */
const hasTabs = ({ modal, status }: ScreenSession): boolean => modal === null && status === 'ready';

/** The new sign-in has happened when the status is `ready` and was `signed-out` since the answer. */
function noteStatus(session: ScreenSession, status: RulesStatus): ScreenSession {
  const flag = <T extends Sent>(sent: T): T => (status === 'signed-out' ? { ...sent, signedOut: true } : sent);
  return {
    ...session,
    waitingFor: Object.fromEntries(Object.entries(session.waitingFor).map(([key, sent]) => [key, flag(sent)])),
    standing: Object.fromEntries(
      Object.entries(session.standing).map(([key, sent]) => {
        const flagged = flag(sent);
        return [key, status === 'ready' && flagged.signedOut ? { ...flagged, signedInAgain: true } : flagged];
      }),
    ),
  };
}

/** A stored answer decides until details are there that were read after it. */
function dropStored(session: ScreenSession, view: RulesView): ScreenSession {
  const over = ([key, { result }]: [string, { result: Result }]): boolean =>
    result.outcome.is === 'stored' && view.details.some((detail) => keyOf(detail) === key && typeof detail.content === 'object' && detail.order > result.order);
  return { ...session, standing: Object.fromEntries(Object.entries(session.standing).filter((entry) => !over(entry))) };
}

/** The tile of the same rule or question, else the one that took its place, else the last, else the tab. */
function tileFor(item: Item & { rule: string | null }, before: readonly Tile[], tiles: readonly Tile[]): FocusTarget {
  const is = (tile: Item) => (other: Item) => other.kind === tile.kind && other.id === tile.id;
  const own = tiles.find(is(item)) ?? tiles.find(({ kind, rule }) => rule !== null && kind === item.kind && rule === item.rule);
  const place = before.findIndex(is(item));
  const kept = before.slice(0, Math.max(place, 0)).findLast((tile) => tiles.some(is(tile)));
  const next = kept === undefined ? 0 : tiles.findIndex(is(kept)) + 1;
  const tile = own ?? tiles[next] ?? tiles.at(-1);
  return tile === undefined ? SELECTED_TAB : { is: 'tile', subject: { kind: tile.kind, id: tile.id } };
}

function show(session: ScreenSession, view: RulesView): ScreenSession {
  const item = openItem(session);
  if (item === null) return session;
  // While an answer is on its way new data changes nothing; it is shown when the result is there (US3-2).
  if (keyOf(item) in session.waitingFor && session.shown !== null) return session;
  const shown = snapshotOf(item, view, session.shown);
  const list = item.kind === 'proposal' ? view.proposals : item.kind === 'rule' ? view.rules : view.questions;
  const isListed = list.state === 'read' ? (list.items as { id: string }[]).some(({ id }) => id === item.id) : null;
  const left = isListed === null ? session.left : isListed ? null : (session.left ?? shown.detail?.order ?? -Infinity);
  return { ...session, shown, agreed: takeOver(session.agreed, shown), left, last: proposalContent(shown) ?? session.last };
}

/** What the modal shows, as one value: when it is another one, the focus moves if its control is gone. */
const rowOf = (session: ScreenSession): string => JSON.stringify([offers(session)?.row, session.modal]);

function takeData(before: ScreenSession, { status, view }: ScreenData, focused: Item | null): Step {
  let session: ScreenSession = { ...before, status };
  if (view !== null) {
    for (const result of [...view.results].sort((a, b) => a.order - b.order)) session = takeResult(session, result, view);
    session = dropStored(session, view);
  }
  session = noteStatus(session, status);
  session.tiles = tilesOf(session.tab, view);
  if (view !== null) session = show(session, view);
  // A confirmation stays only while the row still offers what it confirms.
  if (session.modal?.is === 'item' && session.modal.step !== 'read' && offers(session)?.actions.includes('confirm-reject') !== true) {
    session.modal = { ...session.modal, step: 'read' };
  }

  const item = openItem(before);
  if (session.modal !== null) {
    if (item !== null && session.tiles.some(({ id }) => id === item.id)) session.around = session.tiles;
    return { session, intent: null, focus: rowOf(session) === rowOf(before) ? null : START_LINE };
  }
  if (item !== null) return closed(session, tileFor(item, before.around, session.tiles));
  session = present(session);
  if (status !== 'ready') return { session, intent: null, focus: status === before.status ? null : START_LINE };
  if (before.status !== 'ready') return { session, intent: null, focus: SELECTED_TAB };
  const tile = focused === null ? undefined : before.tiles.find(({ kind, id }) => kind === focused.kind && id === focused.id);
  const isGone = tile !== undefined && !session.tiles.some(({ kind, id }) => kind === tile.kind && id === tile.id);
  return { session, intent: null, focus: isGone ? tileFor(tile, before.tiles, session.tiles) : null };
}

// ---- actions ----

/** The modal is closed: what belongs to it is dropped, and what waited for it is shown. */
function closed(session: ScreenSession, focus: FocusTarget): Step {
  return {
    session: present({
      ...session,
      modal: null,
      shown: null,
      agreed: null,
      left: null,
      last: null,
      opener: null,
    }),
    intent: null,
    focus: session.status === 'ready' ? focus : START_LINE,
  };
}

function close(session: ScreenSession): Step {
  const { modal, opener } = session;
  if (modal?.is !== 'item') return { session, intent: null, focus: null };
  if (modal.step !== 'read') return { session: { ...session, modal: { ...modal, step: 'read' } }, intent: null, focus: { is: 'action', action: 'reject' } };
  // The sentence of an ended sign-in goes with the modal that showed it.
  const standing = Object.fromEntries(
    Object.entries(session.standing).filter(([key, { result, signedInAgain }]) => key !== keyOf(modal) || result.outcome.is !== 'signed-out' || signedInAgain !== true),
  );
  const isThere = opener?.is === 'tile' && session.tiles.some((tile) => keyOf(tile) === keyOf(opener.subject));
  return closed({ ...session, standing }, isThere ? opener : tileFor(modal, session.around, session.tiles));
}

function open(session: ScreenSession, { kind, id }: Item, view: RulesView | null): Step {
  const nothing: Step = { session, intent: null, focus: null };
  // Approved rules and questions follow in phases 4 and 5.
  if (session.modal !== null || session.status !== 'ready' || view === null || kind !== 'proposal') return nothing;
  const tile = session.tiles.find((each) => each.kind === kind && each.id === id);
  if (tile === undefined) return nothing;
  const key = keyOf(tile);
  const opened: ScreenSession = {
    ...session,
    modal: { is: 'item', kind, id, rule: tile.rule, step: 'read' },
    // A change that came while it was closed is shown as a change.
    agreed: (session.waitingFor[key] ?? session.standing[key])?.state ?? null,
    last: null,
    opener: { is: 'tile', subject: { kind, id } },
    around: session.tiles,
  };
  return { session: show(opened, view), intent: { name: 'studio-rules-open-item', detail: { kind, id } }, focus: START_LINE };
}

/** An answer goes out: from now on it is on its way, so a second press finds nothing to press. */
function send(session: ScreenSession, item: Item, action: Sent['action'], version: { text: string }, view: RulesView | null, intent: RulesIntent): Step {
  const key = keyOf(item);
  const sent: Sent = { action, sentAt: highest(view), about: version.text, state: session.agreed, signedOut: false };
  const modal = session.modal?.is === 'item' ? { ...session.modal, step: 'read' as const } : session.modal;
  return {
    session: { ...session, modal, standing: without(session.standing, key), waitingFor: { ...session.waitingFor, [key]: sent } },
    intent,
    focus: START_LINE,
  };
}

/** What is asked for again is being read from this moment on, so a second press finds nothing to press. */
function readingAgain(shown: Snapshot, id: string): Snapshot {
  if (!hasContent(shown.detail)) return { ...shown, detail: shown.detail === null ? null : { ...shown.detail, content: 'reading' } };
  return { ...shown, preview: { version: id, order: shown.preview?.order ?? -Infinity, content: 'reading' } };
}

function press(session: ScreenSession, { action, message }: Extract<SessionEvent, { is: 'press' }>, view: RulesView | null): Step {
  const stay = (next: ScreenSession, focus: FocusTarget | null): Step => ({ session: next, intent: null, focus });
  const { modal, shown } = session;
  if (modal === null) {
    if (action === 'retry') return { session, intent: { name: 'studio-rules-retry', detail: {} }, focus: null };
    if (action === 'check-address') return { session, intent: { name: 'studio-rules-check-address', detail: {} }, focus: null };
    if (action === 'sign-in') return { session, intent: { name: 'studio-rules-sign-in', detail: {} }, focus: null };
    if (action === 'close-message') return stay({ ...session, messages: session.messages.filter(({ result }) => result.order !== message) }, SELECTED_TAB);
    return stay(session, null);
  }
  if (modal.is !== 'item' || offers(session)?.actions.includes(action) !== true) return stay(session, null);
  if (action === 'sign-in') return { session, intent: { name: 'studio-rules-sign-in', detail: {} }, focus: null };
  if (shown === null) return stay(session, null);
  const content = proposalContent(shown);
  switch (action) {
    case 'read-again':
      return {
        session: { ...session, shown: readingAgain(shown, modal.id) },
        intent: { name: 'studio-rules-open-item', detail: { kind: modal.kind, id: modal.id } },
        focus: START_LINE,
      };
    case 'go-on':
      return stay({ ...session, agreed: goOn(session.agreed, shown) }, START_LINE);
    case 'back':
      return close(session);
    case 'reject':
      return stay({ ...session, modal: { ...modal, step: 'confirm-reject' } }, START_LINE);
  }
  if (content === null) return stay(session, null);
  const { version, inForce } = content;
  if (action === 'confirm-reject') {
    return send(session, modal, 'reject', version, view, { name: 'studio-rule-reject', detail: { version: version.id } });
  }
  if (action !== 'approve') return stay(session, null);
  const carries = carriesStatement(asNow(version, session), inForce, shown.preview);
  return send(session, modal, 'approve', version, view, {
    name: 'studio-rule-approve',
    detail: {
      version: version.id,
      publicStatement: carries,
      shown: { detail: shown.detail?.order ?? null, preview: carries ? (shown.preview?.order ?? null) : null },
    },
  });
}

/** The next state after an event, at most one intent, and where the focus goes. */
export function step(before: ScreenSession, event: SessionEvent, data: ScreenData): Step {
  const isAction = event.is !== 'data' && hasTabs(before);
  const session = isAction ? { ...before, there: before.messages.map(({ result }) => result.order) } : before;
  switch (event.is) {
    case 'data':
      return takeData(session, data, event.focused ?? null);
    case 'choose-tab':
      return { session: { ...session, tab: event.tab, tiles: tilesOf(event.tab, data.view) }, intent: null, focus: null };
    case 'open-item':
      return open(session, event, data.view);
    case 'close':
      return close(session);
    case 'press':
      if (event.action !== 'see-rules' || session.modal !== null) return press(session, event, data.view);
      return { session: { ...session, tab: 'rules', tiles: tilesOf('rules', data.view) }, intent: null, focus: SELECTED_TAB };
  }
}
